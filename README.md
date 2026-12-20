# Flexi-Note translations

The words of the [Flexi-Note](https://www.flexinote.xyz) Android app, one file per language.
Anyone can correct a translation or add a language here; every change becomes part of the next
release of the app.

The English file is the source. The others were first written by machine and are corrected by
people who speak the language, so a word that sounds wrong to you probably is: please fix it.

## Layout

```
strings/values/strings.xml          English (the source)
strings/values-ko/strings.xml       Korean
strings/values-ja/strings.xml       Japanese
strings/values-b+zh+Hans/           Chinese, simplified
strings/values-b+zh+Hant/           Chinese, traditional
strings/values-pt-rBR/              Portuguese (Brazil)
strings/values-in/                  Indonesian (Android's folder name for it is "in")
...
```

The folder names are Android's resource qualifiers: a language code (`values-fr`), a language and
region (`values-pt-rBR`), or a BCP 47 tag with `b+` (`values-b+zh+Hant`).

## Correcting a translation

1. Open the `strings.xml` of the language and change the text between `<string ...>` and `</string>`.
   The `name="..."` must stay as it is: that is how the app finds the text.
2. Keep the placeholders. `%1$s` and `%1$d` are filled in by the app (a name, a number); every
   placeholder of the English string has to be in the translation, in whatever order the sentence
   needs. The comment above the English string says what each one is.
3. Escape as Android needs it: `\'` for an apostrophe, `\"` for a double quote, `&amp;` for `&`,
   `&lt;` for `<`. `\n` is a line break.
4. A `<plurals>` block needs one `<item>` per plural form of the language (`one`, `few`, `many`,
   `other`...); `other` is always there.
5. Run the check (needs [Node.js](https://nodejs.org)):

   ```
   node check.mjs values-fr
   ```

   It reports a missing or extra placeholder, a bare apostrophe, a name the source does not have,
   and how many strings are still in English. It runs on every pull request as well.
6. Open a pull request.

## Adding a language

1. Copy `strings/values/strings.xml` to the new folder (see the names above) and translate it.
   Leave out `app_name`, `page_indicator` and `site_language_path`: they are not translated.
2. Run `node check.mjs values-xx`. A string you leave in English can be left out of the file:
   the app shows the English one until it is translated.
3. Open a pull request. The app itself lists the languages it offers (`AppLanguage.kt` and
   `res/xml/locales_config.xml` in the app repository); we add the new one there when the pull
   request is merged.

## Style

Write the way the system's own screens read in your language: plain and short, polite but not
stiff, no jargon. Tool and button labels sit in a narrow toolbar and must stay short. Use one word
for one thing throughout (note, library, page, trash, folder, tab, window, sync, backup, plan,
token). `Flexi-Note`, `Google Drive`, `Google Play`, `Gemini`, `PDF`, `API` and the plan names
`Free`, `Plus` and `AI` stay as they are.

## Licence

By contributing you agree that your translation is shipped inside the app under the app's terms.
