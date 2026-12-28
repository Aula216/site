#!/usr/bin/env bash
# Starts an image of Sam with a volume of its own and signs in to its website
# with the link of the first start, which is where a new Sam is set up.
#
# Usage: check-image.sh IMAGE
set -euo pipefail

image=$1
name=sam-check-$$

finish() {
  docker logs "$name" 2>&1 | tail -n 20
  docker rm --force --volumes "$name" > /dev/null
}
trap finish EXIT

docker run --detach --name "$name" --read-only --tmpfs /tmp --cap-drop ALL \
  --security-opt no-new-privileges --publish 127.0.0.1::8080 "$image" > /dev/null
site=http://$(docker port "$name" 8080 | head -n 1)

link=
for _ in $(seq 30); do
  link=$(docker logs "$name" 2>&1 | grep -o 'link\.[^" ]*' || true)
  [ -z "$link" ] || break
  sleep 1
done

curl --fail --silent --show-error --retry 5 --retry-all-errors --retry-delay 1 \
  --header 'Content-Type: application/json' --data "{\"link\":\"$link\"}" --output /dev/null "$site/site/session"

echo "the image works"
