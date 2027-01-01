# Task roadmap

- [x] Refresh TrustLens screens using the selected Cloud & Coral dashboard direction.
- [x] Add a GitHub Actions workflow that builds on every push and verifies Netlify output.
- [x] Verify the production build and generated Netlify publish and server-function outputs.
- [x] Run scanner and route tests; commit all request changes.
- [x] Fix the preview startup error by loading the Netlify adapter only for production builds.
- [x] Verify preview startup and deployment build outputs; commit the fix.
- [x] Replace active sign-in and scan persistence flows with Firebase Authentication and Firestore.
- [x] Add owner-only Firestore rules and project configuration without migrating existing records.
- [x] Verify auth and registration screens, anonymous scanning, Firebase service calls, and the production build.
- [ ] Enable Email/Password and Google sign-in, publish Firestore rules, then exercise profile, scan history, and deletion with a Firebase test account.
