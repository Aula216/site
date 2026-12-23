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
	group = "general"
)

// fakeSite answers the bot as the library does.
type fakeSite struct {
	commands []command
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
	case r.URL.Path == "/api/bot/command":
		var got command

		_ = json.NewDecoder(r.Body).Decode(&got)
		f.commands = append(f.commands, got)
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

func open(t *testing.T, fake *fakeSite) *botkittest.Room {
	t.Helper()

	return openWith(t, fake, group)
}

func openWith(t *testing.T, fake *fakeSite, groupSetting string) *botkittest.Room {
	t.Helper()

	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)

	return botkittest.NewGroup(t, newBot(),
		botkittest.Setting("LIBRARY_URL", server.URL+"/"),
		botkittest.Setting("LIBRARY_TOKEN", token),
		botkittest.Setting("LIBRARY_GROUP", groupSetting))
}

func TestCommandGoesToTheSiteAsItsWriter(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "Listo, 100% tuyo."}}
	room := open(t, fake)

	got := room.Write("ana", "!cubro jueves 14:00")
	if got.Text() != "Listo, 100% tuyo." || got.Reaction != "✅" {
		t.Errorf("the bot said %q and reacted %q", got.Text(), got.Reaction)
	}

	if len(fake.commands) != 1 {
		t.Fatalf("the site got %d commands", len(fake.commands))
	}

	sent := fake.commands[0]
	if sent.From != "ana" || sent.Command != "cubro" || sent.Args != "jueves 14:00" {
		t.Errorf("the site got %+v", sent)
	}
}

func TestRefusalAndAnUnreachableSite(t *testing.T) {
	fake := &fakeSite{answer: reply{Text: "Ese turno ya no está libre."}}
	room := open(t, fake)

	got := room.Write("ana", "!cubro")
	if got.Text() != "Ese turno ya no está libre." || got.Reaction != "❌" {
		t.Errorf("the bot said %q and reacted %q", got.Text(), got.Reaction)
	}

	fake.down = true

	got = room.Write("ana", "!turnos")
	if got.Text() != unreachable {
		t.Errorf("the bot said %q", got.Text())
	}
}

func TestLinkingWorksOnlyInPrivate(t *testing.T) {
	fake := &fakeSite{answer: reply{OK: true, Text: "Listo."}}
	room := open(t, fake)

	room.Write("ana", "!vincular ABCD2345")

	if len(fake.commands) != 0 {
		t.Error("a code written in the group reached the site")
	}

	if got := room.WriteDirect("ana", "!vincular ABCD2345"); got.Text() != "Listo." {
		t.Errorf("the bot said %q", got.Text())
	}
}

func TestNoticesAreSaidOnce(t *testing.T) {
	fake := &fakeSite{
		due:         []notice{{Key: "late", Text: "La sala sigue cerrada."}, {Key: "shift", To: "ana", Text: "Tu turno."}},
		failConfirm: 1,
	}
	room := open(t, fake)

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

func TestNoticesForTheGroupWaitForItsAddress(t *testing.T) {
	fake := &fakeSite{due: []notice{{Key: "late", Text: "La sala sigue cerrada."}, {Key: "shift", To: "ana", Text: "Tu turno."}}}
	room := openWith(t, fake, "")

	got := room.Advance(askEvery)
	if len(got.Messages) != 1 || got.Messages[0].To != "ana" {
		t.Errorf("the bot sent %+v", got.Messages)
	}

	if len(fake.due) != 1 || fake.due[0].Key != "late" {
		t.Errorf("the site is left with %+v", fake.due)
	}
}
