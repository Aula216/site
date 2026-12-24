package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/risinghq/botkit/botkittest"
)

const (
	token = "secret"
	// group is the only group of the test room.
	group = "general"
)

// fakeSite answers the bot as the library does.
type fakeSite struct {
	messages []message
	answer   reply
	due      []notice
	// failConfirm makes the site lose that many confirmations.
	failConfirm int
	down        bool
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
	case r.Method == http.MethodGet:
		_ = json.NewEncoder(w).Encode(f.due)
	case f.failConfirm > 0:
		f.failConfirm--

		w.WriteHeader(http.StatusInternalServerError)
	default:
		var got struct{ Key string }

		_ = json.NewDecoder(r.Body).Decode(&got)

		var left []notice

		for _, each := range f.due {
			if each.Key != got.Key {
				left = append(left, each)
			}
		}

		f.due = left

		w.WriteHeader(http.StatusNoContent)
	}
}

func (f *fakeSite) last(t *testing.T) message {
	t.Helper()

	if len(f.messages) == 0 {
		t.Fatal("the site got no message")
	}

	return f.messages[len(f.messages)-1]
}

// open starts the bot in a group that has the given setting, such as
// LIBRARY_GROUP.
func open(t *testing.T, fake *fakeSite, setting string) *botkittest.Room {
	t.Helper()

	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)

	return botkittest.NewGroup(t, newBot(),
		botkittest.Setting("LIBRARY_URL", server.URL+"/"),
		botkittest.Setting("LIBRARY_TOKEN", token),
		botkittest.Setting(setting, group))
}

func TestMessagesReachTheSiteWithTheirWriterAndPlace(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "Listo, 100% tuyo."}}
	staff := open(t, fake, "LIBRARY_GROUP")
	public := open(t, fake, "LIBRARY_PUBLIC_GROUP")

	cases := map[string]struct {
		write func(from, text string) botkittest.Answer
		text  string
		want  message
	}{
		"librarians": {staff.Write, "!cubro jueves 14:00", message{"ana", placeStaff, "!cubro jueves 14:00"}},
		"public":     {public.Write, "!libro óptica", message{"ana", placePublic, "!libro óptica"}},
		"private":    {public.WriteDirect, "¿tienen óptica?", message{"ana", placeDirect, "¿tienen óptica?"}},
	}

	for name, each := range cases {
		got := each.write("ana", each.text)
		if got.Text() != "Listo, 100% tuyo." || got.Reaction != "" {
			t.Errorf("%s: the bot said %q and reacted %q", name, got.Text(), got.Reaction)
		}

		if sent := fake.last(t); sent != each.want {
			t.Errorf("%s: the site got %+v", name, sent)
		}
	}
}

func TestTalkBetweenMembersStaysInTheGroup(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "Hola."}}
	room := open(t, fake, "LIBRARY_PUBLIC_GROUP")

	room.Write("ana", "¿alguien va hoy?")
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
	room := open(t, fake, "LIBRARY_PUBLIC_GROUP")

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
	room := open(t, fake, "LIBRARY_GROUP")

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

func TestNoticesAreSaidOnce(t *testing.T) {
	fake := &fakeSite{
		due: []notice{
			{Key: "late", To: placeStaff, Text: "La sala sigue cerrada."},
			{Key: "shift", To: "ana", Text: "Tu turno."},
		},
		failConfirm: 1,
	}
	room := open(t, fake, "LIBRARY_GROUP")

	got := room.Advance(askEvery)
	if len(got.Messages) != 2 || got.Messages[0].To != group || got.Messages[1].To != "ana" {
		t.Fatalf("the bot sent %+v", got.Messages)
	}

	if len(fake.due) != 1 {
		t.Fatalf("%d notices are left", len(fake.due))
	}

	got = room.Advance(3 * askEvery)
	if len(got.Messages) != 0 || len(fake.due) != 0 {
		t.Errorf("the bot repeated %+v, and %d notices are left", got.Messages, len(fake.due))
	}
}

func TestNoticesForAGroupWaitForItsAddress(t *testing.T) {
	fake := &fakeSite{due: []notice{
		{Key: "late", To: placeStaff, Text: "La sala sigue cerrada."},
		{Key: "open", To: placePublic, Text: "La sala está abierta."},
	}}
	room := open(t, fake, "LIBRARY_PUBLIC_GROUP")

	got := room.Advance(askEvery)
	if len(got.Messages) != 1 || got.Messages[0].Text != "La sala está abierta." {
		t.Errorf("the bot sent %+v", got.Messages)
	}

	if len(fake.due) != 1 || fake.due[0].Key != "late" {
		t.Errorf("the site is left with %+v", fake.due)
	}
}
