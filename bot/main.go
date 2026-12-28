// Command bot carries messages between WhatsApp and the library's site.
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
		Name:      "sam",
		Platforms: []messaging.Platform{whatsapp.Platform()},
		Modules:   []module.New{newLibrary},
		Site:      true,
	}
}
