# Search&Find Frontend QA

Browser automation ran against the existing app at `http://localhost:4000` using the cached Chromium. Playwright is a frontend development dependency. The test account, item, and uploaded PNG are fictional and remain in the database/storage; no records were deleted.

| Test ID | Steps performed | Expected result | Actual result | Pass/Fail | Screenshot |
|---|---|---|---|---|---|
| A1 — Visitor registration | Open `/login`, switch to Register, verify the `Email Address` label and visitor/personal-email explanation, capture the blank registration form, register a unique `example.com` user, and check redirect and stored role. | Registration succeeds, redirects to Search, and account role is ordinary user. | Passed: registration succeeded, redirected to `/search`, and role was `user` (not admin). | Pass | `visitor-registration.png` |
| B1 — Photo upload and display | Submit a fictional item with a generated PNG under 5 MB at `ETCS`; inspect Item Details, refresh, filter Search by `ETCS`, verify the exact location query, inspect the Search image, and refresh Search. | Upload persists, image displays in Search and Item Details after refresh, and location filtering finds it using the saved value. | Passed: report submitted; image loaded in Item Details and Search before and after refresh; filter request used exact value `ETCS` and returned the item. | Pass | `location-filtering.png`, `search-item-photo.png`, `item-details-photo.png` |
| QA1 — Production build | Run `npm run build --prefix frontend`. | TypeScript and production bundle build successfully. | Passed. | Pass | N/A |
| QA2 — Diff whitespace check | Run `git diff --check`. | No whitespace errors. | Passed. | Pass | N/A |

`visitor-ui-qa.mjs` does not print or capture the generated password, authentication token, or request headers. The registration screenshot was taken before any fields were filled.
