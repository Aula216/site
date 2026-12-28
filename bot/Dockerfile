# The image of Sam, for docs/bot.md.
FROM golang:1.27.5-trixie AS build

WORKDIR /src

COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download

COPY *.go ./
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /bot . \
    && mkdir /data

# It has the certificates and the time zones that the bot needs, and no shell.
FROM gcr.io/distroless/static-debian13

COPY --from=build /bot /usr/local/bin/bot
COPY --from=build --chown=10001:10001 --chmod=0700 /data /data

ENV HOME=/tmp BOTKIT_STORE_PATH=/data/botkit.db BOTKIT_HTTP_ADDR=:8080

USER 10001:10001
WORKDIR /data
VOLUME /data
EXPOSE 8080

ENTRYPOINT ["bot"]
CMD ["run"]
