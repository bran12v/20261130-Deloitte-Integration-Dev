# Week 04 Setup — Install Docker Desktop

Install Docker Desktop, create a Docker Hub account with an access token, and check that all of it works. It takes about 45 minutes, most of it waiting for a download and a restart. Finish **before the Docker morning**: the lecture uses Docker from its first minute. There is nothing to turn in.

You need permission to install software, about 10 GB of free disk space, and 8 GB of memory or more. On a company laptop, start today: if the installer is blocked, your IT department needs time to help.

## 1. Install

Follow the steps for your operating system only.

### Windows

1. Open PowerShell **as administrator** (right-click, **Run as administrator**) and run the command below. It installs WSL 2, the part of Windows that runs Linux, which Docker Desktop uses. Restart the computer when it asks.

   ```bash
   wsl --install
   ```

2. Download **Docker Desktop for Windows** from docker.com/products/docker-desktop and run the installer. Keep **Use WSL 2 instead of Hyper-V** checked.
3. Restart if the installer asks. Start **Docker Desktop** from the Start menu and accept the terms. You can skip the sign-in and the survey.
4. Wait until the lower left corner of the Docker Desktop window says **Engine running**.

### macOS

1. Download **Docker Desktop for Mac** from docker.com/products/docker-desktop. Choose **Apple silicon** for an M-series Mac and **Intel chip** for an older one (the Apple menu, **About This Mac**, says which you have).
2. Open the `.dmg` file and drag Docker to Applications. Start Docker from Applications, accept the terms, and allow it to install its helper when it asks for your password.
3. Wait until the lower left corner of the Docker Desktop window says **Engine running**.

### Ubuntu or Debian

Linux uses Docker Engine, with no Docker Desktop. Follow the "Install using the apt repository" steps for your distribution at docs.docker.com/engine/install, which also install the Compose plugin. Then let your user run `docker` without `sudo`, and log out and in again:

```bash
sudo usermod -aG docker $USER
```

## 2. A Docker Hub account and an access token

Docker Hub is the public server that images are downloaded from. It limits downloads for visitors who are not logged in, and a classroom shares one internet connection, so everybody logs in.

1. Create a free account at hub.docker.com (the **Personal** plan). Choose a username you can remember: you type it in class.
2. Sign in on hub.docker.com. Open your account menu, then **Account settings**, then **Personal access tokens**, and choose **Generate new token**.
3. Give it the description `mean-training`, set the access permissions to **Read & Write**, and generate it.
4. Copy the token and store it in your password manager. **It is shown once.**
5. Log in from a terminal. Put your own username in place of `your-dockerhub-username`. When it asks for a password, paste the token; nothing appears while you paste.

   ```bash
   docker login -u your-dockerhub-username
   ```

   You are logged in when the last line says `Login Succeeded`.

> **Warning:** Paste the access token, not your account password, and never put the token in a file inside a project folder. If you lose it, delete it on hub.docker.com and generate a new one.

## 3. Check that it works

Open a **new** terminal (one that was open before the install does not see Docker) and run these three commands.

```bash
docker version
```

```bash
docker compose version
```

```bash
docker run --rm node:26-alpine node --version
```

The third command downloads an image the first time, so it needs a minute.

You are done when you see this. Newer version numbers are fine, and macOS and Linux print `darwin` or `linux` where this says `windows`. What must be there: a `Server` section in the first output, a version that starts with `v2` in the second, and a Node version on the last line of the third.

```
Client:
 Version:           28.3.3
 OS/Arch:           windows/amd64

Server: Docker Desktop 4.45.0 (203075)
 Engine:
  Version:          28.3.3
  OS/Arch:          linux/amd64
```

```
Docker Compose version v2.39.2-desktop.1
```

```
Unable to find image 'node:26-alpine' locally
26-alpine: Pulling from library/node
...
Status: Downloaded newer image for node:26-alpine
v26.15.1
```

Two more downloads save the class a wait. Each prints a list of layers and ends with a line that starts `Status: Downloaded newer image for`.

```bash
docker pull postgres:18-alpine
```

```bash
docker pull node:26.13.1-alpine3.24
```

## If something goes wrong

| Symptom | Fix |
|---------|-----|
| `docker : The term 'docker' is not recognized ...` or `docker: command not found` | The terminal was open before the install. Close every terminal (VS Code's too) and open a new one. |
| `docker version` prints the Client section, then `error during connect` or `Cannot connect to the Docker daemon` | Docker Desktop is not running. Start it and wait for **Engine running**. On Linux: `sudo systemctl start docker`. |
| Docker Desktop says WSL needs an update, or that the WSL installation is incomplete (Windows) | In an administrator PowerShell, run `wsl --update`, then restart Docker Desktop. |
| Docker Desktop says virtualization is not enabled (Windows) | Virtualization is switched off in the computer's firmware (BIOS). On a company laptop, ask IT to enable it; on your own, the setting is in the firmware menu under a name such as "Intel VT-x" or "SVM Mode". |
| The installer is blocked, or asks for an administrator password you do not have | Ask your IT department today, and tell the instructor. |
| Docker Desktop stays on "Starting the Docker Engine" for more than five minutes (Windows) | Quit Docker Desktop from its icon near the clock, run `wsl --shutdown` in PowerShell, and start Docker Desktop again. |
| `permission denied while trying to connect to the Docker daemon socket` (Linux) | Run the `usermod` line from step 1, then log out and in again. |
| `docker: 'compose' is not a docker command` (Linux) | The Compose plugin is missing: `sudo apt install -y docker-compose-plugin`. |
| `docker login` answers `unauthorized: incorrect username or password` | Use your Docker Hub **username**, not your email address, and paste the **token**, not your account password. |
| `toomanyrequests: You have reached your unauthenticated pull rate limit` | You are not logged in. Do step 2, then run the command again. |

If you are still stuck, bring the exact error message to the instructor before the Docker morning.
