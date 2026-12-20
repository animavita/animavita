# Account deletion anonymizes the User

Deleting an account clears the User's name, email, password, phone number, location and photo, and marks the row `deleted`. The row itself stays.

Removing the row would be the plain reading of "delete my account". We did not, because Adoption Requests, Reports and Blocks reference a User by id. Finished requests are kept so the other person's history still makes sense, and Reports and Blocks are kept so deleting an account cannot be used to escape one. A missing row would leave all of those pointing at nothing, which is the dangling-reference problem ADR-0003 already ruled out for Pets.

Anonymizing also frees the email: the field is cleared rather than flagged, so the same address can sign up again as a new User. Nothing links the new account to the old one.

The Role is kept. It is not personal data, and a finished request still has to say who was the Owner and who the Adopter.

What happens to what the User left behind:

- **Owner:** each `available` Pet is removed, which denies its pending requests with `pet_removed` (ADR-0003). `adopted` Pets stay `adopted` (ADR-0007), because the adoption happened. Every photo of every Pet is deleted from storage; the Pet's text is kept.
- **Adopter:** `pending` requests become `cancelled`, and Pet Likes are deleted (ADR-0005).
- **Both:** every session is deleted. Finished requests, Reports and Blocks are kept.

Other people see **Deleted user** wherever the account appeared. The API sends `deleted: true` next to a blank name and the app supplies the words, so they go through `t()`.

## Consequences

- Code that reads a User must cope with a missing name and email. Anything that looks a User up by email must refuse a missing email, because a missing value would otherwise match every deleted User.
- The email is removed from the row, not set to an empty string. If a unique index on `email` is ever added, it must be partial (only rows that have an email), or a second deleted User would collide with the first.
- The password is checked in the usecase. A wrong one is an `UnauthorizedError` and nothing changes.
- The User row is written last. Every earlier step is safe to repeat, so a failure partway leaves the person able to sign in and try again.
- An access token already issued keeps working until it expires, because it is not tied to a session. It cannot refresh, and the account has nothing left in it.

## State at the time of writing

Pet Status (#309), withdrawing a posting (#322), the Wishlist (#314), Reports (#343) and Blocks (#345) were not built when this was written, so the usecase does what the current model allows:

- Pets are **hard-deleted**, after their pending requests are denied with `pet_removed`. Nothing can be `adopted` yet (#312). Once `removed` exists, the owner cascade should switch to it, so the Pet's text is kept as above, and skip `adopted` Pets.
- Pet Likes are not deleted, because none exist. #314 should delete an Adopter's likes when it lands.
- A hard-deleted Pet drops out of an Adopter's request list, because the list joins to Pets.
