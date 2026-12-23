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

type command struct {
	From    messaging.Address `json:"from"`
	Command string            `json:"command"`
	Args    string            `json:"args"`
}

type reply struct {
	OK   bool   `json:"ok"`
	Text string `json:"text"`
}

// notice is something to say. To is empty for the librarians' group.
type notice struct {
	Key  string            `json:"key"`
	To   messaging.Address `json:"to"`
	Text string            `json:"text"`
}

func (s *site) run(ctx context.Context, cmd command) (reply, error) {
	var answer reply

	err := s.call(ctx, http.MethodPost, "command", cmd, &answer)

	return answer, err
}

func (s *site) notices(ctx context.Context) ([]notice, error) {
	var due []notice

	err := s.call(ctx, http.MethodGet, "notices", nil, &due)

	return due, err
}

func (s *site) delivered(ctx context.Context, key string) error {
	return s.call(ctx, http.MethodPost, "notices", map[string]string{"key": key}, nil)
}

func (s *site) call(ctx context.Context, method, path string, input, output any) error {
	var body io.Reader

	if input != nil {
		encoded, err := json.Marshal(input)
		if err != nil {
			return fmt.Errorf("encode the request: %w", err)
		}

		body = bytes.NewReader(encoded)
	}

	req, err := http.NewRequestWithContext(ctx, method, s.url+"/api/bot/"+path, body)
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
		return fmt.Errorf("%s %s: the site answered %s", method, path, res.Status)
	}

	if output == nil {
		return nil
	}

	err = json.NewDecoder(io.LimitReader(res.Body, maxAnswer)).Decode(output)
	if err != nil {
		return fmt.Errorf("read the answer to %s: %w", path, err)
	}

	return nil
}
