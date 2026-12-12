# Task roadmap

- [x] Refresh TrustLens screens using the selected Cloud & Coral dashboard direction.
- [x] Add a GitHub Actions workflow that builds on every push and verifies Netlify output.
- [x] Verify the production build and generated Netlify publish and server-function outputs.
- [x] Run scanner and route tests; commit all request changes.
- [x] Fix the preview startup error by loading the Netlify adapter only for production builds.
- [x] Verify preview startup and deployment build outputs; commit the fix.
- [ ] Replace active sign-in and scan persistence flows with Firebase Authentication and Firestore.
- [ ] Add owner-only Firestore rules and project configuration without migrating existing records.
- [ ] Verify routes, auth UI, scanner persistence flow, history, and rules; document Firebase setup requirements.
