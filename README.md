# kitdesigna.github.io

Website for KIT DESIGNA. Static, runs on GitHub Pages.

- new kit: add it to `KITS` in `build.py`, put the files in `assets/` (see comment there), then run
  `python3 make_wallpapers.py && python3 build.py`
- weekly vote: change `VOTE` in `build.py` (new `id` = counts start at zero), run `python3 build.py`
- votes / requests / ratings: Supabase. Run `supabase/setup.sql` once in the SQL editor,
  then put Project URL + anon key into `js/config.js`
