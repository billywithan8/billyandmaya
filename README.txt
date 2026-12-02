Billy & Maya — website files

index.html        the page
css/style.css     how it looks
js/config.js      YOUR SETTINGS (Supabase URL + key, journey start date, music)
js/letters.js     the letters in the mailbox (newest at the top)
js/app.js         how it works (no need to touch)
assets/           all the art, sounds and the song
assets/letters/   the letter images (1200 x 1600)
supabase-setup.sql  paste into Supabase → SQL Editor → Run (change the code word first)

Follow the setup guide for the step-by-step.

New letter: save it as assets/letters/letter-4.jpg (1200 x 1600), then add a line
at the top of the list in js/letters.js. Her mailbox badge shows it as new.
