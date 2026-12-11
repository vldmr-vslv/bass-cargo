# Triage Labels

The skills speak in terms of four canonical triage roles. This file maps those roles to the actual strings used in this project.

| Canonical role    | String in this project | Meaning                                    |
| ----------------- | ---------------------- | ------------------------------------------ |
| `needs-triage`    | `needs-triage`         | Not evaluated yet                          |
| `ready-for-agent` | `ready-for-agent`      | Fully specified, an agent can take it      |
| `ready-for-human` | `ready-for-human`      | Needs a human: judgement, access, design   |
| `wontfix`         | `wontfix`              | Will not be actioned                       |

When a skill names a role, use the string from the right-hand column.

On a local-markdown tracker these are the values of the `Status:` line in a ticket file, not real labels.

There is deliberately no `needs-info` role: it exists upstream to park a ticket while waiting on the person who reported it, and this project has no external reporters. Bring it back the day someone else files tickets here.

Edit the right-hand column to match whatever vocabulary the tracker already uses.
