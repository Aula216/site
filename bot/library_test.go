package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"slices"
	"testing"
	"time"

	"github.com/risinghq/botkit/botkittest"
	"github.com/risinghq/botkit/messaging"
)

const (
	token = "secret"
	// group is the only group of the test room.
	group = messaging.Address("general")
)

// fakeSite answers the bot as the library does.
type fakeSite struct {
	messages []message
	answer   reply
	due      []notice
	// failSaid makes that many calls with something said fail.
	failSaid int
	down     bool
}

func (f *fakeSite) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	switch {
	case f.down:
		w.WriteHeader(http.StatusBadGateway)
	case r.Header.Get("Authorization") != "Bearer "+token:
		w.WriteHeader(http.StatusUnauthorized)
	case r.URL.Path == "/api/bot/message":
		var got message

		_ = json.NewDecoder(r.Body).Decode(&got)
		f.messages = append(f.messages, got)
		_ = json.NewEncoder(w).Encode(f.answer)
	default:
		var got struct{ Said []string }

		_ = json.NewDecoder(r.Body).Decode(&got)

		if len(got.Said) > 0 && f.failSaid > 0 {
			f.failSaid--

			w.WriteHeader(http.StatusInternalServerError)

			return
		}

		f.due = slices.DeleteFunc(f.due, func(each notice) bool { return slices.Contains(got.Said, each.Key) })
		_ = json.NewEncoder(w).Encode(f.due)
	}
}

func (f *fakeSite) last(t *testing.T) message {
	t.Helper()

	if len(f.messages) == 0 {
		t.Fatal("the site got no message")
	}

	return f.messages[len(f.messages)-1]
}

// open starts the bot in a group.
func open(t *testing.T, fake *fakeSite) *botkittest.Room {
	t.Helper()

	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)

	return botkittest.NewGroup(t, newBot(),
		botkittest.Setting("LIBRARY_URL", server.URL+"/"),
		botkittest.Setting("LIBRARY_TOKEN", token))
}

func TestMessagesReachTheSiteWithTheirWriterAndGroup(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "Listo, 100% tuyo."}}
	room := open(t, fake)

	cases := []struct {
		write      func(from, text string) botkittest.Answer
		text, want string
		inGroup    bool
	}{
		{room.Write, "!cubro jueves 14:00", "!cubro jueves 14:00", true},
		{room.WriteDirect, "¿tienen óptica?", "¿tienen óptica?", false},
		{room.Write, "Sam, ¿tienen óptica?", "¿tienen óptica?", true},
		{room.Write, "hola sam", "!ayuda", true},
	}

	for _, each := range cases {
		got := each.write("ana", each.text)
		if got.Text() != "Listo, 100% tuyo." || got.Reaction != "" {
			t.Errorf("%s: the bot said %q and reacted %q", each.text, got.Text(), got.Reaction)
		}

		sent := fake.last(t)
		if sent.From != "ana" || sent.Text != each.want {
			t.Errorf("%s: the site got %+v", each.text, sent)
		}

		if inGroup := sent.Group != nil && *sent.Group == group; inGroup != each.inGroup {
			t.Errorf("%s: the site got the group %v", each.text, sent.Group)
		}
	}
}

func TestTalkBetweenMembersStaysInTheGroup(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "Hola."}}
	room := open(t, fake)

	room.Write("ana", "¿alguien va hoy?")
	room.Write("ana", "creo que sam lo sabe")
	room.Write("ana", "samuel va hoy")
	room.Write("ana", "2")

	if len(fake.messages) != 0 {
		t.Fatalf("the site got %+v", fake.messages)
	}

	hello := room.Write("ana", "!ayuda")
	room.Reply("luis", hello.Messages[0], "¿y óptica?")

	if sent := fake.last(t); sent.From != "luis" || sent.Text != "¿y óptica?" {
		t.Errorf("the site got %+v", sent)
	}
}

func TestANumberPicksFromTheListOfWhoeverAsked(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "1. Óptica\n2. Mecánica", Options: []string{"!libro A", "!libro B"}}}
	room := open(t, fake)

	room.Write("ana", "!libro x")

	fake.answer = reply{OK: true, Text: "Disponible."}

	room.Write("luis", "2")

	if len(fake.messages) != 1 {
		t.Fatalf("the number of another person reached the site: %+v", fake.messages)
	}

	for number, want := range map[string]string{"2": "!libro B", "1": "!libro A"} {
		room.Write("ana", number)

		if sent := fake.last(t); sent.Text != want {
			t.Errorf("%s sent %q", number, sent.Text)
		}
	}
}

func TestRefusalSilenceAndAnUnreachableSite(t *testing.T) {
	fake := &fakeSite{answer: reply{Text: "Ese turno ya no está libre."}}
	room := open(t, fake)

	got := room.Write("ana", "!cubro")
	if got.Text() != "Ese turno ya no está libre." || got.Reaction != refused {
		t.Errorf("the bot said %q and reacted %q", got.Text(), got.Reaction)
	}

	fake.answer = reply{OK: true}

	got = room.WriteDirect("ana", "ok")
	if len(got.Messages) != 0 || got.Reaction != "" {
		t.Errorf("the bot sent %+v and reacted %q", got.Messages, got.Reaction)
	}

	fake.down = true

	got = room.Write("ana", "!turnos")
	if got.Text() != unreachable {
		t.Errorf("the bot said %q", got.Text())
	}
}

// line is a transport that notes who got a text, and refuses some of them.
type line struct {
	messaging.Transport

	refuses messaging.Address
	reached []messaging.Address
}

var errRefused = errors.New("refused")

func (l *line) SendText(_ context.Context, to messaging.Address, _ string) (messaging.Sent, error) {
	if to == l.refuses {
		return messaging.Sent{}, errRefused
	}

	l.reached = append(l.reached, to)

	return messaging.Sent{}, nil
}

func TestNoticesAreSaidOnce(t *testing.T) {
	fake := &fakeSite{due: []notice{
		{Key: "late", To: group, Text: "La sala sigue cerrada."},
		{Key: "shift", To: "ana", Text: "Tu turno."},
	}}
	room := open(t, fake)

	got := room.Advance(3 * askEvery)
	if len(got.Messages) != 2 || got.Messages[0].To != string(group) || got.Messages[1].To != "ana" {
		t.Fatalf("the bot sent %+v", got.Messages)
	}

	if len(fake.due) != 0 {
		t.Errorf("%d notices are left", len(fake.due))
	}
}

func TestNoticesAreNotRepeatedWhenTheSiteFails(t *testing.T) {
	fake := &fakeSite{due: []notice{{Key: "shift", To: "ana"}}, failSaid: 1}
	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)

	lib := &library{site: newSite(server.URL, token)}
	phone := &line{}

	if err := lib.tell(t.Context(), phone, time.Now()); err == nil {
		t.Error("the failure of the site is not reported")
	}

	if err := lib.tell(t.Context(), phone, time.Now()); err != nil {
		t.Error(err)
	}

	if len(phone.reached) != 1 || len(fake.due) != 0 {
		t.Errorf("the bot wrote to %v, and %d notices are left", phone.reached, len(fake.due))
	}
}

func TestANoticeThatCannotBeSentStaysDue(t *testing.T) {
	fake := &fakeSite{due: []notice{{Key: "late", To: group}, {Key: "shift", To: "ana"}}}
	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)

	lib := &library{site: newSite(server.URL, token)}
	phone := &line{refuses: group}

	if err := lib.tell(t.Context(), phone, time.Now()); !errors.Is(err, errRefused) {
		t.Errorf("the bot reported %v", err)
	}

	if len(phone.reached) != 1 || len(fake.due) != 1 || fake.due[0].Key != "late" {
		t.Errorf("the bot wrote to %v, and the site is left with %+v", phone.reached, fake.due)
	}
}
