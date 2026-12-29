---
name: council
description: Reviews a branch for Redline's "Council review" and "Run council" with the /code-review skill, and saves the findings for Redline to show. Use only when a message starts with /council.
---

Redline (the Herdr code review mod) sent this request:

$ARGUMENTS

1. Take the diff range (such as `origin/main...HEAD`) and the findings file path from the request.
2. Call the Skill tool with skill `code-review` and args `medium <diff range>`. Follow it, but only review: don't edit files, commit, push or post comments.
3. Check each finding against the code and drop the ones you can't confirm.
4. Write the confirmed findings to the findings file in the JSON format the request gives. Overwrite the file. Write `[]` if there are none.
   - `line` must be a line that `git diff <diff range>` shows, or Redline can't post the comment. If the problem is elsewhere, use the closest changed line and name the real place in `body`.
   - Write `body` as a short, polite review comment: the problem, when it happens, and a suggested fix. It is posted under the user's name.
5. Summarise the findings in a few lines.
