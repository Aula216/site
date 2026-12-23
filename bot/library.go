package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/risinghq/botkit/messaging"
	"github.com/risinghq/botkit/module"
)

const askEvery = 20 * time.Second

const unreachable = "No pude hablar con la página de la biblioteca. Prueba otra vez en un momento."

// library passes commands to the site and brings back what the site has to say.
type library struct {
	site *site
	// group is empty until the operator reads its address in the log.
	group messaging.Address
	log   *slog.Logger
	// said holds the notices sent and not yet confirmed, so a site that fails
	// between the two does not make the bot repeat itself.
	said map[string]bool
}

func newLibrary(_ context.Context, host module.Host) (module.Module, error) {
	lib := &library{
		site:  newSite(host.Env.Required("LIBRARY_URL"), host.Env.Required("LIBRARY_TOKEN")),
		group: messaging.Address(host.Env.String("LIBRARY_GROUP", "")),
		log:   host.Log,
		said:  map[string]bool{},
	}

	commands := []module.Command{
		lib.command("abrir", "Marca que llegaste y abre la sala", "abrir [hora]", module.InBoth, "abrir", "abrir 14:00"),
		lib.command("cerrar", "Marca que te vas", "cerrar", module.InBoth),
		lib.command("turnos", "Tus turnos y los que están libres", "turnos", module.InBoth),
		lib.command("cubro", "Toma un turno libre", "cubro [día] [hora]", module.InBoth, "cubro", "cubro jueves 14:00"),
		lib.command("cambio", "Deja libre un turno tuyo", "cambio [día] [hora]", module.InBoth, "cambio jueves 14:00"),
		lib.command("vincular", "Une este WhatsApp a tu cuenta de la biblioteca", "vincular CÓDIGO", module.InDirect),
	}

	return module.Module{
		Commands: append(commands, spanishHelp(host.Prefix, commands)),
		Jobs:     []module.Job{{Name: "notices", Every: askEvery, Run: lib.tell}},
	}, nil
}

// spanishHelp lists the commands, since the help of the kit is in English.
func spanishHelp(prefix string, commands []module.Command) module.Command {
	var list strings.Builder

	for _, cmd := range commands {
		fmt.Fprintf(&list, "- `%s%s`: %s\n", prefix, cmd.Usage, cmd.Description)
	}

	return module.Command{
		Name: "ayuda", Description: "Esta lista", Usage: "ayuda", Place: module.InBoth,
		Run: func(ctx context.Context, req module.Request) error {
			return req.Reply(ctx, "%s", strings.TrimSpace(list.String()))
		},
	}
}

func (l *library) command(name, description, usage string, place module.Place, examples ...string) module.Command {
	return module.Command{
		Name: name, Description: description, Usage: usage, Place: place, Examples: examples,
		Run: func(ctx context.Context, req module.Request) error {
			if l.group == "" {
				l.log.InfoContext(ctx, "LIBRARY_GROUP is not set", "this chat", req.Message.Chat)
			}

			answer, err := l.site.run(ctx, command{From: req.Message.User, Command: name, Args: req.Args})
			if err != nil {
				l.log.ErrorContext(ctx, "command failed", "command", name, "error", err)

				return messaging.Refuse(unreachable)
			}

			if !answer.OK {
				return messaging.Refuse("%s", answer.Text)
			}

			return req.Reply(ctx, "%s", answer.Text)
		},
	}
}

// tell delivers what the site has to say and confirms each notice. One that
// fails does not hold back the others, and the site gives it again.
func (l *library) tell(ctx context.Context, transport messaging.Transport, _ time.Time) error {
	due, err := l.site.notices(ctx)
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

func (l *library) deliver(ctx context.Context, transport messaging.Transport, due notice) error {
	to := due.To
	if to == "" {
		to = l.group
	}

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
