# ShareBite

ShareBite is a front-end surplus food donation platform that helps donors publish
extra food and recipients discover and request it. The project demonstrates a
complete role-based user journey for reducing food waste and strengthening local
community sharing.


## Features

- Browse available food listings by search text, category, and pickup location
- Create, edit, and remove donation listings
- Register or log in as a donor, recipient, or administrator
- Send, accept, reject, and cancel food requests
- Mark accepted donations as collected
- View role-specific dashboards and platform statistics
- Use demo accounts for quick role testing
- Store users, donations, requests, and sessions in browser `localStorage`
- Show responsive layouts and temporary toast notifications
- Separate pages for food browsing, how it works, and food safety

## Technologies Used

- HTML
- CSS
- JavaScript
- Browser Web Storage API (`localStorage`)
- Google Fonts
- Local JPEG image asset

No framework, build tool, package manager, database, or backend is required.

## Project Structure

```text
.
|-- index.html
|-- css/
|   `-- style.css
|-- js/
|   `-- app.js
|-- src/
|   `-- assets/
|       `-- image.jpg
|-- readme.txt
`-- README.md
```

- `index.html` contains the application layout and page sections.
- `css/style.css` provides responsive styling, dashboards, modals, cards, and
  notifications.
- `js/app.js` implements navigation, authentication-like flows, browser storage,
  filtering, requests, and role dashboards.
- `src/assets/image.jpg` contains the local home-page hero image.

### Run Locally

#### Option 1: VS Code Live Server

1. Open this project folder in VS Code.
2. Install the **Live Server** extension.
3. Open `index.html`.
4. Click **Go Live** or choose **Open with Live Server**.
5. Open the address shown by Live Server, normally
   `http://127.0.0.1:5500`.

## Demo Accounts

The application creates demo accounts and sample listings on its first load.
The login page also includes buttons that sign in automatically for each role.

| Role | Email | Password |
|---|---|---|
| Donor | `donor@gmail.com` | `donor123` |
| Recipient | `recipient@gmail.com` | `recipient123` |
| Admin | `admin@gmail.com` | `admin123` |

## How the App Works

### User Roles

- **Donor:** publishes and manages listings, reviews incoming requests, accepts
  or rejects requests, and marks accepted food as collected.
- **Recipient:** browses food, sends requests, views request history, and cancels
  requests.
- **Admin:** reviews platform users and listings, removes listings, marks
  requested food as collected, and monitors platform totals.

### Listing and Request Workflow

```text
Food: available -> requested -> collected
                    -> removed

Request: pending -> accepted -> collected
                 -> rejected
                 -> cancelled
```

- A new listing begins in `available` status.
- A recipient's pending request remains linked to the listing.
- Accepting a request changes the listing to `requested`.
- Rejecting or cancelling a request returns the listing to `available`.
- Collection changes both the accepted request and listing to `collected`.

## Browser Data

ShareBite uses the following browser storage keys:

| Key | Purpose |
|---|---|
| `sb_users` | Registered and demo accounts |
| `sb_food` | Food listings |
| `sb_requests` | Recipient requests |
| `sb_session` | Currently logged-in user |

To reset the demonstration, remove these keys using the browser's Developer
Tools and refresh the page. The app will seed the demo accounts and sample
donations again.

## Food Safety

The project includes a food-safety information page, but it does not verify,
inspect, or certify donated food. Donors and recipients should:

- Check freshness and use-by or best-before dates
- Use clean, suitable containers
- Maintain safe storage temperatures
- Disclose allergens and handling information
- Never share spoiled or contaminated food
- Follow applicable local food-safety rules

## Limitations

- Data is stored only in the current browser and does not sync across devices.
- Passwords are stored as plain text and are not suitable for sensitive use.
- There is no secure backend, password hashing, or server-side authorization.
- Users can inspect or modify browser storage using developer tools.
- No email verification, password recovery, real-time messaging, or payment
  system is included.
- Listings are not safety checked or legally verified.

## Future Improvements

- Add a secure Node.js, PHP, Python, or Java backend
- Add a SQL or NoSQL database
- Implement password hashing and secure sessions
- Add email verification and account recovery
- Add server-side role permissions
- Add image uploads, maps, geolocation, and scheduling
- Add notifications, reporting, allergy fields, and moderation
- Add automated unit and end-to-end tests
- Add accessibility and multilingual support

## PROJECT CONCLUSION
----------------------

ShareBite demonstrates a complete front-end user journey for a community
surplus-food platform. It shows how HTML provides structure, CSS provides
responsive design, and JavaScript provides state, validation, navigation,
authentication-like behavior, and data management.
