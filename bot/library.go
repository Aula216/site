package main

import (
	"context"
	"errors"
	"log/slog"
	"strings"
	"sync"
	"time"

	"github.com/risinghq/botkit/messaging"
	"github.com/risinghq/botkit/module"
)

const (
	askEvery = 20 * time.Second
	refused  = "❌"

	unreachable = "No pude hablar con la página de la biblioteca. Prueba otra vez en un momento."
)

// The places that the site tells apart, which are also what a notice names
// instead of an address.
const (
	placeDirect = "direct"
	placeStaff  = "staff"
	placePublic = "public"
)

// library passes messages to the site and brings back what the site has to say.
type library struct {
	site *site
	// staff and public are empty until the operator reads their addresses in the
	// log.
	staff, public messaging.Address
	prefix        string
	log           *slog.Logger
	pending       *pending
	// asking is held for reading while the site answers. An answer can make a
	// notice needless, so none is fetched before the site has settled it.
	asking sync.RWMutex
	// said holds the notices sent and not yet confirmed, so a site that fails
	// between the two does not make the bot repeat itself.
	said map[string]bool
}

func newLibrary(_ context.Context, host module.Host) (module.Module, error) {
	lib := &library{
		site:    newSite(host.Env.Required("LIBRARY_URL"), host.Env.Required("LIBRARY_TOKEN")),
		staff:   messaging.Address(host.Env.String("LIBRARY_GROUP", "")),
		public:  messaging.Address(host.Env.String("LIBRARY_PUBLIC_GROUP", "")),
		prefix:  host.Prefix,
		log:     host.Log,
		pending: newPending(),
		said:    map[string]bool{},
	}

	return module.Module{
		Wants:     lib.wants,
		OnMessage: lib.answer,
		Jobs:      []module.Job{{Name: "notices", Every: askEvery, Run: lib.tell}},
	}, nil
}

// wants takes what is written to the bot: anything in private, and in a group a
// command, a mention, a reply or the number of a list. The people of the
// account that the bot runs on write to others from it, so only a command or a
// number of theirs counts.
func (l *library) wants(msg messaging.Message) bool {
	if strings.TrimSpace(msg.WithoutTag()) == "" {
		return false
	}

	_, picks := l.pending.picked(askerOf(msg), msg.WithoutTag(), time.Now())

	return picks || strings.HasPrefix(msg.Text, l.prefix) || !msg.FromMe && msg.ForBot()
}

func (l *library) answer(ctx context.Context, msg messaging.Message, chat *messaging.Chat) error {
	who := askerOf(msg)

	text := msg.WithoutTag()
	if option, ok := l.pending.picked(who, text, time.Now()); ok {
		text = option
	}

	l.asking.RLock()
	answer, err := l.site.answer(ctx, message{From: msg.User, Place: l.placeOf(ctx, msg), Text: text})
	l.asking.RUnlock()

	if err != nil {
		l.log.ErrorContext(ctx, "message failed", "error", err)

		answer = reply{Text: unreachable}
	}

	l.pending.offer(who, answer.Options, time.Now())

	return say(ctx, chat, answer)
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

// placeOf tells the site who reads the answer. A group that is not the
// librarians' is public, so nothing meant for them is said in it by mistake.
func (l *library) placeOf(ctx context.Context, msg messaging.Message) string {
	switch {
	case !msg.Group:
		return placeDirect
	case msg.Chat == l.staff:
		return placeStaff
	case msg.Chat != l.public:
		l.log.InfoContext(ctx, "a group without a setting", "this chat", msg.Chat)
	}

	return placePublic
}

// tell delivers what the site has to say and confirms each notice. One that
// fails does not hold back the others, and the site gives it again.
func (l *library) tell(ctx context.Context, transport messaging.Transport, _ time.Time) error {
	l.asking.Lock()
	due, err := l.site.notices(ctx)
	l.asking.Unlock()

	if err != nil {
		return err
	}

	var failed []error

	for _, each := range due {
		err := l.deliver(ctx, transport, each)
		if err != nil {
			failed = append(failed, err)
		}
	}

	return errors.Join(failed...)
}

func (l *library) addressOf(to string) messaging.Address {
	switch to {
	case placeStaff:
		return l.staff
	case placePublic:
		return l.public
	default:
		return messaging.Address(to)
	}
}

func (l *library) deliver(ctx context.Context, transport messaging.Transport, due notice) error {
	to := l.addressOf(due.To)
	if to == "" {
		return nil
	}

	if !l.said[due.Key] {
		_, err := transport.SendText(ctx, to, due.Text)
		if err != nil {
			return err
		}

		l.said[due.Key] = true
	}

	err := l.site.delivered(ctx, due.Key)
	if err != nil {
		// The site gives the notice again, and the next turn only confirms it.
		l.log.WarnContext(ctx, "confirm a notice", "key", due.Key, "error", err)

		return nil
	}

	delete(l.said, due.Key)

	return nil
}
