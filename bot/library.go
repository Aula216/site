package main

import (
	"context"
	"errors"
	"log/slog"
	"net/url"
	"regexp"
	"strings"
	"time"

	"github.com/risinghq/botkit/messaging"
	"github.com/risinghq/botkit/module"
)

const (
	askEvery = 20 * time.Second
	refused  = "❌"

	unreachable = "No pude hablar con la página de la biblioteca. Prueba otra vez en un momento."
)

var errNotAddress = errors.New("not an address that starts with https://")

// called finds the name of the bot at the start of a message, which in a group
// is how people talk to somebody.
var called = regexp.MustCompile(`(?i)^\s*(?:hola,?\s+)?sam\b[\s,:.!]*`)

// library passes messages to the site and brings back what the site has to say.
type library struct {
	site    *site
	prefix  string
	log     *slog.Logger
	pending *pending
	// said holds the keys of the notices sent that the site does not know of
	// yet. It outlives a call that fails, so the bot does not repeat itself.
	said []string
}

func newLibrary(_ context.Context, host module.Host) (module.Module, error) {
	host.Env.Offer("Library",
		module.Setting{
			Key:   "LIBRARY_URL",
			Title: "Address of the library's site",
			About: "The first of the two lines that the site gives in Gestión → Sam → Crear llave, after the =.",
			Check: checkAddress,
		},
		module.Setting{
			Key:    "LIBRARY_TOKEN",
			Title:  "Key of the library's site",
			About:  "The second of the two lines, after the =. A new key ends the one before.",
			Secret: true,
		})

	lib := &library{
		site:    newSite(host.Env.Required("LIBRARY_URL"), host.Env.Required("LIBRARY_TOKEN")),
		prefix:  host.Prefix,
		log:     host.Log,
		pending: newPending(),
	}

	return module.Module{
		Wants:     lib.wants,
		OnMessage: lib.answer,
		Jobs:      []module.Job{{Name: "notices", Every: askEvery, Run: lib.tell}},
	}, nil
}

func checkAddress(value string) error {
	address, err := url.Parse(value)
	if err != nil || address.Host == "" || address.Scheme != "http" && address.Scheme != "https" {
		return errNotAddress
	}

	return nil
}

// wants takes what is written to the bot: anything in private, and in a group a
// command, its name, a mention, a reply or the number of a list. The people of
// the account that the bot runs on write to others from it, so only a command or
// a number of theirs counts.
func (l *library) wants(msg messaging.Message) bool {
	text := msg.WithoutTag()
	if strings.TrimSpace(text) == "" {
		return false
	}

	_, picks := l.pending.picked(askerOf(msg), text, time.Now())

	return picks || strings.HasPrefix(msg.Text, l.prefix) ||
		!msg.FromMe && (msg.ForBot() || called.MatchString(text))
}

func (l *library) answer(ctx context.Context, msg messaging.Message, chat *messaging.Chat) error {
	who := askerOf(msg)

	text := l.withoutName(msg.WithoutTag())
	if option, ok := l.pending.picked(who, text, time.Now()); ok {
		text = option
	}

	asked := message{From: msg.User, Text: text}
	if msg.Group {
		asked.Group = &msg.Chat
	}

	answer, err := l.site.answer(ctx, asked)
	if err != nil {
		l.log.ErrorContext(ctx, "message failed", "error", err)

		answer = reply{Text: unreachable}
	}

	l.pending.offer(who, answer.Options, time.Now())

	return say(ctx, chat, answer)
}

// withoutName is what somebody asks after the name of the bot. The name alone
// asks what it can do.
func (l *library) withoutName(text string) string {
	name := called.FindString(text)
	if name == "" {
		return text
	}

	if rest := strings.TrimPrefix(text, name); rest != "" {
		return rest
	}

	return l.prefix + "ayuda"
}

func say(ctx context.Context, chat *messaging.Chat, answer reply) error {
	if answer.Text == "" {
		return nil
	}

	err := chat.Send(ctx, answer.Text)
	if err != nil || answer.OK {
		return err
	}

	return chat.React(ctx, refused)
}

func askerOf(msg messaging.Message) asker { return asker{chat: msg.Chat, user: msg.User} }

// tell says what is due and tells the site, which answers with what is still
// due. It ends when a round says nothing, because all was said or because what
// is left cannot be sent now.
func (l *library) tell(ctx context.Context, transport messaging.Transport, _ time.Time) error {
	for {
		due, err := l.site.notices(ctx, l.said)
		if err != nil {
			return err
		}

		l.said = nil

		var failed []error

		for _, each := range due {
			_, err := transport.SendText(ctx, each.To, each.Text)
			if err != nil {
				failed = append(failed, err)

				continue
			}

			l.said = append(l.said, each.Key)
		}

		if len(l.said) == 0 {
			return errors.Join(failed...)
		}
	}
}
