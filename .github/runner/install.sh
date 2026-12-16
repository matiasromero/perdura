#!/usr/bin/env bash
# Installs the perdura runner on the Ubuntu CI host. Run it with sudo, next to
# guard.sh. It asks for a registration token, which GitHub expires in one hour.
set -euo pipefail

version=2.339.0
sha256=f0838d46be1acab720e7d01fdb60ff7b3b5b6c763c3de9d045aadfcbbb4a1599
user=ci-perdura
dir=/opt/ci/perdura
guard=/usr/local/lib/ci-runner-perdura/guard.sh
service=ci-runner-perdura.service
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

[ "$(id -u)" = 0 ] || { echo "Run it with sudo." >&2; exit 1; }
[ "$(uname -m)" = x86_64 ] || { echo "Expected an x86_64 host." >&2; exit 1; }
[ ! -e "$dir" ] || { echo "$dir already exists. Nothing was changed." >&2; exit 1; }
[ -f "$here/guard.sh" ] || { echo "guard.sh is missing next to this script." >&2; exit 1; }
command -v python3 > /dev/null || { echo "python3 is required." >&2; exit 1; }

read -rsp "Registration token: " token
echo
[ -n "$token" ] || { echo "Empty token." >&2; exit 1; }

# A user of its own, without sudo or the docker group.
id "$user" > /dev/null 2>&1 || useradd --create-home --shell /bin/bash "$user"
chmod 750 "/home/$user"

install -D -o root -g root -m 0755 "$here/guard.sh" "$guard"

archive="$(mktemp)"
trap 'rm -f "$archive"' EXIT
curl -fsSL -o "$archive" \
  "https://github.com/actions/runner/releases/download/v$version/actions-runner-linux-x64-$version.tar.gz"
echo "$sha256  $archive" | sha256sum --check --quiet

install -d -o "$user" -g "$user" -m 0750 "$dir"
tar xzf "$archive" -C "$dir"
chown -R "$user:$user" "$dir"

cd "$dir"
runuser -u "$user" -- ./config.sh --unattended \
  --url https://github.com/matiasromero/perdura \
  --token "$token" --name perdura-linux-1 --labels perdura-linux
runuser -u "$user" -- cp bin/runsvc.sh runsvc.sh
runuser -u "$user" -- chmod 755 runsvc.sh

cat > "/etc/systemd/system/$service" <<UNIT
[Unit]
Description=GitHub Actions runner for matiasromero/perdura
After=network-online.target
Wants=network-online.target

[Service]
User=$user
WorkingDirectory=$dir
ExecStart=$dir/runsvc.sh
Environment=ACTIONS_RUNNER_HOOK_JOB_STARTED=$guard
Restart=always
RestartSec=10
KillMode=process
KillSignal=SIGTERM
TimeoutStopSec=5min
CPUWeight=50
MemoryHigh=6G
MemoryMax=8G
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ReadWritePaths=$dir /home/$user

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now "$service"
systemctl --no-pager --lines=5 status "$service"
