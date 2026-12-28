# OmniDesk

[**Open live demo**](https://ghaaani.github.io/omnidesk-ai/) · [Français](README.fr.md) · [Code](docs/app.js) · [Test](tests/smoke.py)

Review a support queue in one place. Route a request, insert an English or French response, edit it and approve it locally. Four fictional conversations are ready to explore.

![OmniDesk — desktop preview](docs/preview.webp)

## Built with

- **Languages:** HTML, CSS and JavaScript for the app, Python for the browser test
- **In the browser:** ES modules, `localStorage`, the native `<dialog>`, Web Audio, Clipboard and JSON export
- **Testing and hosting:** Playwright and GitHub Pages
- **Skills shown:** support workflow design, keyword rules that explain themselves, English and French replies, privacy in exports

No framework, no build step and no hosted AI model.

## Try it in a minute

1. Open **Guest 104**, assign **IT support** and add a note. Click **Insert saved reply** to draft a French answer about account access.
2. Review and edit the wording. **Approve reply** adds it to the thread with an approval stamp, and **Copy** takes the approved text. Nothing is sent. **Resolve** closes the request. Reopen it to continue.
3. Select **New request**, choose English and enter “I need my invoice today.” The window says where the request will go and which words decided it, while you type. Open the **Urgent** tab. Correct the topic by hand if the suggestion is wrong.
4. Use **Export approved** to download JSON. Verify that private notes, incoming messages and unfinished drafts are absent.

## How it works

### Review workflow

- Incoming examples receive a local ticket number. A first-match keyword list selects Access, Admissions, Schedule, Fees or General. It matches whole words, so “coffee” is not read as a fee, and the operator can correct the topic. The deciding words are underlined in the message. A separate urgency rule flags time-sensitive phrases. The operator chooses the team.
- Each category has two saved replies. Changing the language affects the next insertion. A confirmation protects an existing draft.
- Only the approval button adds a reply to the reviewed list. The exporter explicitly selects ticket ID, channel, language and approved text. It cannot remove personal details typed into an approved reply.
- State is saved to `omnidesk.inbox.1` in localStorage, including internal notes and drafts. **Reset inbox** discards changes and restores the examples.

## Run locally

Clone the repository and serve the static files with Python 3. No build step or API key is required for the web app.

```sh
git clone https://github.com/Ghaaani/omnidesk-ai.git
cd omnidesk-ai
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [localhost:8080](http://127.0.0.1:8080/). GitHub Pages serves `main` → `/docs`.

## Verification

Test the French suggestion, assignment, local approval, close and reopen actions, persistence, JSON export, urgent English invoice routing and empty search results.

In a second terminal at the repository root, run the browser test against the local site.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/smoke.py
```

## Scope and limitations

This browser edition models the review stage of a messaging bridge. It uses editable rules and templates without a hosted AI model or credentials. Channels are simulated. There is no live webhook, voice processing, message delivery, access control or cross-device synchronization. Internal notes are visible to anyone with access to this browser. Use fictional text only.

## Design reference

[Chatwoot · Shared inbox](https://www.chatwoot.com/features/shared-inbox) — the shared queue and saved responses informed the separation of drafts, internal notes and approvals.
