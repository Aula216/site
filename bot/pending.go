package main

import (
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/risinghq/botkit/messaging"
)

// choiceLasts is how long a number answers the last list that the bot wrote.
const choiceLasts = 10 * time.Minute

// asker is one person in one chat.
type asker struct {
	chat, user messaging.Address
}

type choices struct {
	options []string
	until   time.Time
}

// pending holds, for each person, the messages behind the numbers of the last
// list they got.
type pending struct {
	mu   sync.Mutex
	last map[asker]choices
}

func newPending() *pending { return &pending{last: map[asker]choices{}} }

// offer replaces the list of who. An answer without options keeps the previous
// one, so a person can pick several from it.
func (p *pending) offer(who asker, options []string, now time.Time) {
	if len(options) == 0 {
		return
	}

	p.mu.Lock()
	defer p.mu.Unlock()

	for each, held := range p.last {
		if now.After(held.until) {
			delete(p.last, each)
		}
	}

	p.last[who] = choices{options: options, until: now.Add(choiceLasts)}
}

// picked is the message that a number stands for, if text is a number of the
// list of who.
func (p *pending) picked(who asker, text string, now time.Time) (string, bool) {
	number, err := strconv.Atoi(strings.TrimSpace(text))
	if err != nil {
		return "", false
	}

	p.mu.Lock()
	defer p.mu.Unlock()

	held, ok := p.last[who]
	if !ok || now.After(held.until) || number < 1 || number > len(held.options) {
		return "", false
	}

	return held.options[number-1], true
}
