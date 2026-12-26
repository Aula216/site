# Backup targets

A target is a bucket outside Cloudflare that gets every
[daily copy](backups.md). It can be at any provider that speaks the S3 protocol,
or on [your own server](#keeping-copies-on-your-own-server). There can be
several.

```bash
export CLOUDFLARE_API_TOKEN=...
bun run backup-target --name backblaze --region us-west-004 \
  --url https://s3.us-west-004.backblazeb2.com/my-bucket --key <access key id>
```

The command asks for the secret access key, writes a small file under `tests/`
and tries to destroy it. When the bucket lets it, the command stops and stores
nothing. Otherwise the settings become the secret `BACKUP_TARGET_BACKBLAZE` of
the Worker, and the next run at 03:00 sends every copy the bucket lacks.

## Preparing the bucket

At the provider:

1. Create a private bucket with Object Lock, and a default retention of 30 days
   in compliance mode. Nobody can shorten that mode, not even with the main key
   of the account.
2. Create a key for that bucket only. It needs to add files and list them. Leave
   out reading and deleting when the provider allows it.
3. To save space, let the provider delete files under `daily/` after 40 days or
   more. With fewer than 35 the Worker sends them again.

Use an account that is not the one of Cloudflare, with its own password.

## How copies are sent

The Worker compares the names in `216-backups` with those in each target and
sends what is missing, up to 100 files a run. A target that was off for some
days catches up by itself, and one that fails does not stop the others. The
Worker never deletes anything in a target. The code is in
[`target.ts`](../src/lib/backup/target.ts) and
[`copies.ts`](../src/lib/backup/copies.ts).

The database is [encrypted](backups.md#the-key-of-the-copies) before it leaves.
The photos are not, because the site shows them to everyone.

## Keeping copies on your own server

[`selfhost/`](../selfhost) runs
[versitygw](https://github.com/versity/versitygw), an S3 server that keeps each
file as a file in a folder. The server needs Docker with Compose, `curl` and
`openssl`.

1. Copy the folder `selfhost/` to the server and run `./setup.sh` there. It
   creates the bucket `copies`, its lock of 30 days, and a user `library` that
   can only add and list files. The passwords go to `.env`.
2. Give the server an address with HTTPS. The storage listens on
   `127.0.0.1:7070`, so either point a proxy there, or use a
   [Cloudflare tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/),
   which opens no port: send its public hostname to `http://storage:7070`, put
   its token in `TUNNEL_TOKEN` in `.env`, and run `./setup.sh` again.
3. Add the target. The secret access key is `LIBRARY_SECRET` in `.env`:

   ```bash
   bun run backup-target --name home --url https://copies.example.org/copies --key library
   ```

The copies are in `data/copies/`. Whoever controls the server can still delete
that folder, so it does not replace the lock of `216-backups`.

## Removing a target

```bash
bunx wrangler secret delete BACKUP_TARGET_BACKBLAZE
```

The files it has stay there.
