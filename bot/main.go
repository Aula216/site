// Command bot carries messages between the librarians' WhatsApp and the site.
// The site decides everything: who may do what, and what each text says.
package main

import (
	"github.com/risinghq/botkit"
	"github.com/risinghq/botkit/messaging"
	"github.com/risinghq/botkit/module"
	"github.com/risinghq/botkit/whatsapp"
)

func main() { botkit.Main(newBot()) }

func newBot() botkit.Bot {
	return botkit.Bot{
		Name:      "bot216",
		Platforms: []messaging.Platform{whatsapp.Platform()},
		Modules:   []module.New{newLibrary},
	}
}
