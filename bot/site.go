package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/risinghq/botkit/messaging"
)

const (
	siteTimeout = 20 * time.Second
	maxAnswer   = 1 << 20
)

// site is the API that the library gives its bot.
type site struct {
	url, token string
	client     *http.Client
}

func newSite(url, token string) *site {
	return &site{url: strings.TrimRight(url, "/"), token: token, client: &http.Client{Timeout: siteTimeout}}
}

// message is what somebody wrote. Group is nil in a private chat.
type message struct {
	From  messaging.Address  `json:"from"`
	Group *messaging.Address `json:"group"`
	Text  string             `json:"text"`
}

// reply is what to say. An empty Text is silence.
type reply struct {
	OK   bool   `json:"ok"`
	Text string `json:"text"`
	// Options holds the message behind each number of a list in Text.
	Options []string `json:"options"`
}

// notice is something to say to a person or a group.
type notice struct {
	Key  string            `json:"key"`
	To   messaging.Address `json:"to"`
	Text string            `json:"text"`
}

func (s *site) answer(ctx context.Context, msg message) (reply, error) {
	var answer reply

	err := s.call(ctx, "message", msg, &answer)

	return answer, err
}

// notices tells the site what was said and brings what is due.
func (s *site) notices(ctx context.Context, said []string) ([]notice, error) {
	var due []notice

	err := s.call(ctx, "notices", map[string][]string{"said": append([]string{}, said...)}, &due)

	return due, err
}

func (s *site) call(ctx context.Context, path string, input, output any) error {
	body, err := json.Marshal(input)
	if err != nil {
		return fmt.Errorf("encode the request: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.url+"/api/bot/"+path, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("prepare the request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.token)
	req.Header.Set("Content-Type", "application/json")

	res, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("ask the site: %w", err)
	}
	defer res.Body.Close()

	if res.StatusCode >= http.StatusMultipleChoices {
		return fmt.Errorf("%s: the site answered %s", path, res.Status)
	}

	err = json.NewDecoder(io.LimitReader(res.Body, maxAnswer)).Decode(output)
	if err != nil {
		return fmt.Errorf("read the answer to %s: %w", path, err)
	}

	return nil
}
