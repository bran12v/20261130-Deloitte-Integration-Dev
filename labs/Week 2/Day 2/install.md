# Week 02 Setup — Install PostgreSQL 18

Install PostgreSQL 18 and check that it works. It takes about 30 minutes, most of it waiting for the installer. Finish **before Thursday morning**: Thursday's lecture uses Postgres from its first minute. There is nothing to turn in.

You need permission to install software and about 1 GB of free disk space. Install version **18**, not an older one, even if your operating system offers one by default.

## 1. Install

Follow the steps for your operating system only.

### Windows

1. Download the PostgreSQL 18 installer from postgresql.org/download/windows (the "Download the installer" link goes to EDB) and run it.
2. Keep every default, with two exceptions:
   - **Select Components:** uncheck Stack Builder.
   - **Password:** type a password for the `postgres` user and **write it down**.
3. Keep port `5432`. At the end, uncheck "Launch Stack Builder at exit" and finish.

### macOS

1. Install and start it with Homebrew:

   ```bash
   brew install postgresql@18
   brew services start postgresql@18
   ```

2. Put its programs on your PATH. Open `$HOME/.zshrc` in your editor and add this line (on an Intel Mac, use `/usr/local/opt/` in place of `/opt/homebrew/opt/`):

   ```bash
   export PATH="/opt/homebrew/opt/postgresql@18/bin:$PATH"
   ```

3. Close the terminal, open a new one, and create the `postgres` user:

   ```bash
   createuser -s postgres
   ```

### Ubuntu or Debian

Run these four lines. Replace `choose-your-own` with a password, and **write it down**.

```bash
sudo apt install -y postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
sudo apt install -y postgresql-18
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'choose-your-own'"
```

On Linux, add `-h localhost` to every `psql` command this week.

> **Warning:** The `postgres` password is the one thing here you cannot look up later, and Thursday's first command asks for it. If you forget it, you reinstall.

## 2. Check that it works

Open a **new** terminal (one that was open before the install does not see it) and run these three commands.

```bash
psql --version
```

```bash
pg_isready -h localhost
```

```bash
psql -U postgres -c "select version()"
```

The third command asks for the `postgres` password; nothing appears while you type it. (macOS does not ask. Linux: add `-h localhost`.)

You are done when you see this. The text after `18.3` differs by operating system; what must match is the `18`.

```
psql (PostgreSQL) 18.3
localhost:5432 - accepting connections
                                 version
-------------------------------------------------------------------------
 PostgreSQL 18.3 on x86_64-windows, compiled by msvc-19.44.35225, 64-bit
(1 row)
```

## If something goes wrong

| Symptom | Fix |
|---------|-----|
| `psql : The term 'psql' is not recognized ...` (Windows) | The installer did not add Postgres to PATH. Press Start, type **environment**, and open **Edit environment variables for your account**. Select **Path**, click **Edit**, then **New**, and paste `C:\Program Files\PostgreSQL\18\bin`. Click **OK** twice, close every terminal (VS Code's too), and open a new one. |
| `localhost:5432 - no response` | The server is not running. Windows: open the Services app and start `postgresql-x64-18`. macOS: `brew services start postgresql@18`. Linux: `sudo systemctl start postgresql`. |
| `password authentication failed for user "postgres"` | Wrong password: it is the one you chose during the install. If it is lost, uninstall and reinstall, or ask the instructor. |
| `role "postgres" does not exist` (macOS) | Run `createuser -s postgres` once. |
| `Peer authentication failed for user "postgres"` (Linux) | Add `-h localhost` to the command. |
| `psql --version` prints a version below 18 | An older Postgres comes first on your PATH. Windows: move `C:\Program Files\PostgreSQL\18\bin` above the older entry in the Path list. macOS: check that the line in `.zshrc` names `postgresql@18`. |
| The installer says port 5432 is in use | Another Postgres is already installed. Ask the instructor before choosing another port: every lecture this week uses 5432. |
| The Windows installer fails partway through | Run it again as administrator (right-click, **Run as administrator**). |

If you are still stuck, bring the exact error message to the instructor before Thursday.
