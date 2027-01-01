# AccessGuard

**Subject**  Cryptography and Network Security

**Concepts**  Role-based access control, separation of duties and account inactivity

Compare a CSV of assigned permissions with role rules and flag inactive accounts.

**[Open the live app](https://rishika1099.github.io/AccessGuard-Permission-Auditor/)**

![AccessGuard sample workflow](preview.png)

## Workflow and architecture

```mermaid
flowchart TD
    N0["Assigned permissions CSV"] --> N1["Match users to role rules"] --> N2["Unknown roles and excess grants"] --> N3["Filtered audit report"]
    N0 --> N4["Check conflicting permissions"] --> N3
    N0 --> N5["Compare last activity with reference date"] --> N3
```

## How JavaScript works in this app

**Check a Viewer account with extra permissions**

1. The browser runs `audit()` in [main.js](src/main.js). Papa Parse reads the CSV, and JavaScript builds a set of allowed permissions for each role.
2. For a Viewer allowed only `read`, the filter below keeps `admin` as an excess grant. Separate rules flag conflicting permissions and inactivity.
3. JavaScript renders the findings and converts the filtered rows back to CSV for download. No account permissions are changed.

From [main.js](src/main.js#L90)

```javascript
const excess = perms.filter((p) => !allowed.has(p));
```

## Using the app

Download the sample to see the schema. List one row per user and separate permissions with vertical bars. Supply a reference date, permitted actions per role and conflicting pairs. The app reports unknown roles, excess grants, conflicts and inactivity. Export respects the filter. Rules are examples and the tool never changes live accounts.

## Development

Use Node 22 or newer. Install dependencies with \`npm ci\`, run \`npm test\`, then \`npm run build\`. Serve the static build with \`python3 -m http.server 8000 --bind 127.0.0.1 --directory docs\`. Visit [localhost](http://127.0.0.1:8000/).

GitHub Pages serves the committed \`docs/\` directory. Edit [the source](src/main.js) and rebuild before publishing. The examples are fictional and the application is a portfolio project.
