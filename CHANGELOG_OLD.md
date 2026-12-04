# Older changes
## 6.3.0 (2026-11-07)
- (@GermanBluefox) Added "Delete received files after (days)": saved voice messages, photos, videos, audio files and documents older than that are deleted, in the file system or in the file storage, checked every hour. 0 (default) keeps them as before

## 6.2.1 (2026-11-07)
- (@GermanBluefox) Videos for the `assistant` instance are stored in the data directory of the instance (`iobroker-data/telegram_0/assistant`, the newest 20) and go along as `iobdisk://` URL, which the assistant reads from any host (js-controller 8.0+). With an older js-controller they still go to the file storage

## 6.2.0 (2026-11-04)
- (@GermanBluefox) Questions to the `assistant` instance (text and voice) wait at most 2 minutes for the answer; after that the user gets "The assistant did not answer in time." instead of no reply at all (e.g. when the assistant restarted meanwhile)
- (@GermanBluefox) Photos and videos are forwarded to the `assistant` instance too: photos (an album as one question, at most 4) with their caption as the question, videos are stored in the file storage of the instance (folder `assistant`, the newest 20) and only their place goes along. Can be switched off with "Photos and videos to the assistant"
- (@GermanBluefox) Added the state `communicate.pathFileUrl`: the `iobdisk://` URL of the last received file (e.g. `iobdisk://pi4/telegram.0/video/2026-11-04_10-00-00.mp4`), which instances on other hosts can read with `readDiskFile(url)` - the path in `communicate.pathFile` is only valid on the host of telegram. Needs js-controller 8.0 and `saveFilesTo: filesystem`, otherwise the state stays empty

## 6.1.0 (2026-11-04)
- (@GermanBluefox) Voice messages are forwarded to the configured `assistant` instance: it recognises the speech and the answer is sent back to the chat with the recognised text in front (🎤 …). The same user check as for text messages applies; a voice message with a caption is answered by its caption. Needs ioBroker.assistant with voice enabled, a speech recognition engine and ffmpeg on the host
- (@GermanBluefox) `send` can return the ids of the sent messages again (`returnMessageIds: true`), to edit or delete the message later; failed recipients come with the reason (#1389)
- (@GermanBluefox) The Blockly block "telegram" has an optional input for the topic (thread id) of a forum group (#952)
- (@GermanBluefox) Completed the Blockly translations for Ukrainian and Chinese

## 6.0.2 (2026-09-12)
- (@GermanBluefox) Updated packages and improved the rules block
- (@patricknitsch) Retried getUpdates 409 conflicts quickly before falling back to a slow restartart

## 6.0.0 (2026-09-02)
- (@GermanBluefox) Adapter requires Node.js >= 22.19 now (required by undici 8)
- (@GermanBluefox) The connection to the telegram servers can be routed through an HTTP(S) or SOCKS5 proxy (new "Use proxy" settings; the old proxy fields had been without function for years)
- (@GermanBluefox) Migrated to `node-telegram-bot-api` v2. Updates are now received via long polling, so the "Polling interval" setting became obsolete and was removed from the configuration dialog. Errors thrown while processing an update are logged by the adapter instead of ending up on the console
- (@GermanBluefox) An empty "API URL" field no longer breaks every API call with "EFATAL: Failed to parse URL" - the default `https://api.telegram.org` is used again (#1371)
- (@GermanBluefox) A `text2command`/`assistant` instance stored in the long form (`system.adapter.text2command.0`, written by the config UI before v1.12.6) is migrated to the short form on startup, so the config dialog shows the selected instance again (#1365)
- (@GermanBluefox) Added the states `communicate.requestLocationLive` (live location is still being shared), `communicate.requestLocationHeading` and `communicate.requestLocationAccuracy` for received (live) locations

## 5.0.4 (2026-09-01)
- (@GermanBluefox) Blockly migrated to TypeScript
- (@bjoernjaeschke87-beep) Live location updates (delivered by Telegram as `edited_message`) now update `communicate.requestLocation` while the location is being shared

## 5.0.3 (2026-08-10)
- (@GermanBluefox) Fixed: the configured `text2command`/`assistant` instance may now also be stored in the long form (`system.adapter.text2command.0`) - the alive check no longer fails with "instance is not running"

## 5.0.2 (2026-08-03)
- (copilot) Adapter requires node.js >= 22 now
- (copilot) Adapter requires admin >= 8.0.0 now
- (@klein0r) admin 8.0.0 and js-controller 6.0.11 (or later) are required
- (@klein0r) Updated dependencies

## 5.0.0-alpha.0 (2026-07-10)
- (@GermanBluefox) Channel posts (from a channel where the bot is an admin) are now received and written to `communicate.request`/`communicate.requestChatId` (previously ignored)
- (@GermanBluefox) Robustness: all `setState` calls now catch their errors (via a `setStateSafe` helper), so a failing state write can no longer cause an unhandled promise rejection
- (@GermanBluefox) Added the state `communicate.chats`: every chat/group the bot receives a message from is remembered as JSON (`id => {title, type}`), so other adapters can offer a chat/group picker
- (@GermanBluefox) Outgoing messages that fail because telegram is unreachable are now queued in memory and resent automatically once the connection is back (bounded queue, permanent errors like "chat not found" are not retried)
- (@GermanBluefox) Documented that an unanswered `ask` returns the string `'__timeout__'`, and that the calling adapter's own `sendTo` timeout (JavaScript adapter defaults to ~20 s) must be larger than the configured answer timeout - otherwise the callback fires early (looks like a "No" answer)
- (@GermanBluefox) A received location or venue is now written to the new state `communicate.requestLocation` as `latitude;longitude` (role `value.gps`), so it can be shown e.g. on a map
- (@GermanBluefox) Fixed: recipients can now be mixed by username and first name in one list - a recipient without a public telegram username is matched by first name even when "store username" is active
- (@GermanBluefox) Added the missing translations for the configuration labels (API URL, port, certificates, media quality, ...) in all languages
- (@GermanBluefox) Robustness: all telegram API calls now catch their errors, so a failing call can no longer terminate the adapter with an unhandled promise rejection
- (@GermanBluefox) The inline keyboard of a broadcast `ask` question is now removed for the user who answered (taken from the pressed callback message)
- (@GermanBluefox) Fixed: the adapter no longer crashes (unhandled promise rejection) when the inline keyboard of an answered/timed-out `ask` question cannot be removed (e.g. "message to edit not found")
- (@GermanBluefox) Fixed: `deleteMessage`/`editMessage*` without an explicit `user`/`chatId` is now executed once for the chat given in its options instead of being broadcast to every user (which made the other users fail)
- (@GermanBluefox) The caption of a received photo/video/document is now written to `communicate.request` (like a normal text message), so image captions are no longer lost
- (@GermanBluefox) Added a "Parsemode" option to the "ask via Telegram" Blockly block, so questions can be formatted with HTML/MarkdownV2
- (@GermanBluefox) Added support for sending files directly from the ioBroker file storage via `iobfile://`, `iobobject://` and `iobstate://` URIs (works with Redis/jsonl where the file is not on the local filesystem)
- (@GermanBluefox) The `/password` message is now deleted from the chat after a successful authentication
- (@GermanBluefox) Fixed: `requestChatId`/`requestMessageId`/`requestUserId` are now set when receiving a photo, document or other media
- (@GermanBluefox) Fixed: sending to a recipient by numeric user id (`{ user: "12345" }`) now works
- (@GermanBluefox) Fixed: no longer crashes when a system notification contains an empty messages list
- (@GermanBluefox) Added an optional `ioBroker.assistant` instance: messages that no internal rule/command matched are forwarded to it and its answer is sent back to the chat
- (@GermanBluefox) Migrated the adapter backend to TypeScript; texts are now provided as `i18n` JSON files loaded via `I18n`
- (@GermanBluefox) The target instance is now checked to be alive before a message is forwarded (text2command/assistant)
- (@GermanBluefox) States without a value are now reported as "uncertain" instead of showing an unset boolean as "ON"
- (@GermanBluefox) Timers are now managed by the adapter and cleared on unload (including pending question timeouts)
- (@GermanBluefox) Fixed: the "allow states" option could not be disabled
- (@GermanBluefox) Fixed: a question timeout could drop other pending questions
- (@GermanBluefox) Fixed: `communicate.responseSilentJson` acknowledged the wrong state
- (@GermanBluefox) Fixed: removed a stray empty entry from the generated command keyboard

## 4.1.0 (2025-03-19)
* (bluefox) Admin component was migrated to TypeScript
* (bluefox) Node.js >= 20.x and js-controller >= 6 and admin >= 7 are required now.

## 4.0.0 (2025-01-13)
* NodeJS >= 20.x and js-controller >= 6 are required
* (simatec) Responsive Design added
* (klein0r) Allow async function calls in ask callback function

## 3.9.0 (2024-07-22)
* (klein0r) Added option to send venue (with title and address)

## 3.8.2 (2024-07-16)
* (bluefox) Username can consist of more than one user. The separator is comma, semicolon or space.

## 3.8.0 (2024-07-14)
* (bluefox) Migrated GUI for Admin 7

## 3.7.1 (2024-07-03)
* (klein0r) Restored translations for messages

## 3.7.0 (2024-07-03)
* (klein0r) Removed default / shadow fiel from Blockly block ask
* (klein0r) Added state to answer last request (same chat)

## 3.6.0 (2024-06-19)
* (klein0r) Save videos which have been recorded with telegram (video_note)
* (klein0r) Added answer timeout to instance configuration
* (klein0r) Added option to send status updates to specific users
* (klein0r) Added states for thread id (of supergroups)

## 3.5.3 (2024-06-18)
* (foxriver76) escape all unallowed characters when sending with notification manager

## 3.5.2 (2024-06-16)
* (foxriver76) escape more unallowed characters when sending with notification manager

## 3.5.1 (2024-06-12)
* (klein0r) Fixed file handling for voice files
* (klein0r) Updated dependencies

## 3.5.0 (2024-06-12)
* (klein0r) Added option to save media files into ioBroker file system (files tab)

## 3.4.1 (2024-06-09)
* (klein0r) Blockly 9 compatibility for new ask block

## 3.4.0 (2024-06-08)
* (klein0r) Updated Blockly definitions
* (klein0r) Added Blockly block to ask questions
* (klein0r) Remove keyboard on answer (or timeout)

## 3.3.2 (2024-05-26)
* (foxriver76) fixed problem with webserver handling

## 3.3.1 (2024-05-25)
* (mcm1957) Dependencies have been updated - especially 'node-telegram-bot-api'
* (mcm1957) see https://github.com/yagop/node-telegram-bot-api/blob/master/CHANGELOG.md

## 3.3.0 (2024-05-25)
* (foxriver76) Adapter has been migrated to `@iobroker/webserver`
* (foxriver76) Adapter supports js-controller 6 now
* (mcm1957) Dependencies have been updated

## 3.2.1 (2024-04-03)
* (PeterVoronov) An error at providing error information has been fixed.

## 3.2.0 (2024-04-02)
* (mcm1957) Adapter requires node.js 18 and js-controller >= 5 now
* (PeterVoronov) The current error is added as a separate property error to the response object (messageId) now.
* (theknut) Added units to responses
* (mcm1957) Dependencies have been updated

## 3.1.0 (2024-02-17)
* (theknut) Option to send state updates without notification sound has been added. [#793]
* (mcm1957) Dependencies have been updated.

## 3.0.1 (2023-12-08)
* (foxriver76) send the actual message too via notification-manager

## 3.0.0 (2023-11-06)
* (boergegrunicke) BREAKING CHANGE: Socks5 support has been removed.
* (PeterVoronov ) Extended and improved the returned list of processed messages.

## 2.0.2 (2023-11-06)
* (mcm1957) Dependencies have been updated.

## 2.0.1 (2023-10-10)
* (boergegrunicke) Incorrect trailing zero in callback of sendTo() has been fixed. [#680]
* (mcm1957) Dependencies have been updated.

## 2.0.0 (2023-10-09)
* (bluefox) Packets were updated.
* (bluefox) BREAKING CHANGE: The minimal node.js version is 16
* (boergegrunicke) BREAKING CHANGE: Return an object with chatId and messageId instead of the message count

## 1.16.0 (2023-06-16)
* (foxriver76) We have added support for the `notification-manager` adapter

## 1.15.6 (2023-02-17)
* (bluefox) Implemented the optional escaping of characters in blockly
* (bluefox) Added the possibility to send updates of states only by changes
* (bluefox) Added option to select the quality of stored images

## 1.15.5 (2023-02-16)
* (bluefox) Added possibility to set `parse_mode` in the text message

## 1.15.2 (2022-11-04)
* (Steff42) Make sure the userid is a string to show warnings in the log
* (bluefox) Added ukrainian language

## 1.15.0 (2022-09-28)
* (klein0r) Fixed custom component (username was missing)
* (klein0r) Translated all objects
* (bluefox) Updated GUI packages and corrected build process

## 1.14.1 (2022-07-04)
* (bluefox) Fixed warnings for `botSendChatId`

## 1.14.0 (2022-07-02)
* (bluefox) Ported config Gui to Admin 6

## 1.13.0 (2022-06-01)
* (klein0r) Added Admin 5 UI config
* (bluefox) Added rule block for javascript as plugin

## 1.12.6 (2022-04-23)
* (Apollon77) Fixed crash cases reported by Sentry

## 1.12.5 (2022-04-19)
* (Apollon77) Fix crash cases reported by Sentry

## 1.12.4 (2022-04-19)
* (Apollon77) Fix crash cases reported by Sentry

## 1.12.3 (2022-04-19)
* (Apollon77) Make sure also not set states can be queried - will return "State not set" in this case!

## 1.12.2 (2022-04-01)
* (Apollon77) Fix crash cases reported by Sentry

## 1.12.0 (2022-03-21)
* (Apollon77) Add new JSON states communication.responseJson and communication.responseSilentJson to also accept json structures (stringified!) to send messages
* (Apollon77) Try to prevent adapter crashes when internet is not available 
* (Apollon77) Add Sentry for crash reporting

## 1.11.1 (2022-01-27)
* (bluefox) fixed the receiving files

## 1.11.0 (2022-01-26)
* (bluefox) Added bruteforce protection
* (bluefox) Extended blockly with `disable_web_preview` option
* (bluefox) added `communicate.responseSilent` state to answer silently

## 1.10.1 (2022-01-26)
* (bluefox) Updated telegram library

## 1.10.0 (2021-07-30)
* (PeterVoronov) Add botSendRaw state to allow processing of the RAW data send by bot
* (Apollon77) Add tier for js-controller 3.3
* (bluefox) Fixed the control of the states

## 1.9.0 (2021-06-26)
* (bluefox) Added the option to not authenticate the new users
* (bluefox) Added the option to disable system messages for specific users

## 1.8.3 (2021-06-26)
* (Nahasapeemapetilon) corrected bug with many simultaneous requests 
* (bluefox) formatting
* (bluefox) implemented editMessageMedia and editMessageCaption
* (bluefox) Encrypt token 
* (bluefox) Corrected error with password
* (bluefox) Corrected error with boolean easy controls

## 1.8.2 (2021-05-28)
* (Diginix) fixed data types

## 1.8.1 (2021-04-20)
* (bluefox) added the admin5 support

## 1.8.0 (2021-02-22)
* (Apollon77/Nahasapeemapetilon) catch several API error cases to hopefully get around  adapter crashes on network errors
* (Nahasapeemapetilon) add support for media groups and multiple image qualities

## 1.7.0 (2021-01-08)
* (bluefox) Support of new Let's Encrypt (only with js-controller 3.2.x)

## 1.6.2 (2020-12-27)
* (fincha) Fixing error with keyboard

## 1.6.1 (2020-12-01)
* (ChristianB86) Added option to set the amount of repeats for telegram call.

## 1.6.0 (2020-11-09)
* (MarkRohrbacher) Allow overriding chatId / user when writing JSON objects to telegram.INSTANCE.communicate.response
* (blazeis) Fix Send message via Response field with Username
* (Garfonso) fill requestRaw also for callbackQuery

## 1.5.9 (2020-05-04)
* (Apollon77) potential error fixed when sending messages
* (Apollon77) webserver initialization optimized again to prevent errors with invalid certificates

## 1.5.8 (2020-04-30)
* (Apollon77) errors on webserver initialization are handled properly

## 1.5.6 (2020-04-04)
* (bluefox) Fixed missing languages for blockly
* (bluefox) Added description of easy-keyboard

## 1.5.5 (2020-04-04)
* (alutov) Fixed bug for telegram users with an empty username
* (Mark Rohrbacher) Allowed JSON objects in telegram.*.communicate.response

## 1.5.4 (2020-03-11)
* (bluefox) Improvement of `callmebot`

## 1.5.3 (2020-02-23)
* (foxriver76) removed usage of adapter.objects
* (Haba) Fix of the response for the "callback_query" event

## 1.5.1 (2020-02-09)
* (bluefox) Invalid parameters were checked

## 1.5.0 (2020-02-03)
* (bluefox) Added voice calls

## 1.4.7 (2019-12-27)
* (Apollon77) Make compatible with js-controller 2.3

## 1.4.6 (2019-12-09)
* (bluefox) Allowed writeOnly states in telegram

## 1.4.4 (2019-11-27)
* (bluefox) New sendTo message "ask" was added (see [Question](#question) )

## 1.4.3 (2019-02-21)
* (BuZZy1337) Bugfix for not yet completely implemented feature

## 1.4.2 (2019-02-18)
* (BuZZy1337) fix for recipients containing spaces
* (BuZZy1337) change loglevel of "getMe" info-messages to debug
* (bluefox) fix scroll in firefox

## 1.4.1 (2019-01-12)
* (simatec) Support for Compact mode

## 1.4.0 (2019-01-06)
* (bluefox) Custom settings for states were added

## 1.3.6 (2018-12-01)
* (Apollon77) fix #78

## 1.3.5 (2018-11-04)
* (BuZZy1337) Fix a small error caused by previous commit

## 1.3.4 (2018-11-04)
* (BuZZy1337) Ask if saved users should be wiped when password is changed.

## 1.3.3 (2018-11-03)
* (BuZZy1337) Show warning if no password is set.

## 1.3.2 (2018-10-28)
* (BuZZy1337) Just minor cosmetic fixes/changes

## 1.3.1 (2018-10-08)
* (bluefox) The ability of enable/disable of states controlling was added

## 1.3.0 (2018-09-19)
* (BuZZy1337) Added possibility to delete authenticated users in the Adapter-Config screen (via Messages tab)
* (BuZZy1337) fixed a problem "building" the Blockly `sendto` block when no adapter instance exists.

## 1.2.7 (2018-08-29)
* (BuZZy1337) Added "disable notification" checkbox to blockly block.
* (BuZZy1337) Added "parse_mode" selector to blockly block.

## 1.2.6 (2018-07-30)
* (BuZZy1337) Added support for sending Messages to Group-Chats via Blockly.

## 1.2.5 (2018-07-11)
* (BuZZy1337) Added possibility to specify more than one recipient. (separated by comma)

## 1.2.4 (2018-06-02)
* (BuZZy1337) remove HTML Tags from Logerror-Messages
* (Apollon77) fix misleading error when setting a value for a state

## 1.2.3 (2018-04-26)
* (Osrx) Added Socks5 settings to config dialog on machines running admin 2.

## 1.2.2 (2018-04-25)
* (kirovilya) Changed library for Proxy Socks5

## 1.2.1 (2018-04-17)
* (Haba) Added support for Proxy Socks5.

## 1.2.0 (2018-03-21)
* (AlGu) Possibility to define polling interval in configuration wizard. Default is 300ms.

## 1.1.4 (2018-03-20)
* (BasGo) Added checks before accessing non-existing options

## 1.1.3 (2018-03-19)
* (BasGo) Fixed issue preventing adapter to terminate correctly
* (BasGo) Fixed issue with wrong callback query id

## 1.1.2 (2018-03-16)
* (BasGo) Reworked configuration and translation

## 1.1.1 (2018-01-26)
* (Haba) New objects: botSendChatId, botSendMessageId

## 1.1.0 (2018-01-24)
* (bluefox) Possibility to send photo, video, document, audio as buffer.

## 1.0.11 (2018-01-23)
* (Haba) Sending an image without intermediate caching

## 1.0.10 (2018-01-18)
* (Haba) Updating for Admin3

## 1.0.9 (2017-11-27)
* (kirovilya) Allow the sending of GIF via sendDocument

## 1.0.8 (2017-10-03)
* (Haba1234) initPolling() this is deprecated. -> startPolling()
* (Haba1234) Add log polling_error and webhook_error.

## 1.0.7 (2017-09-27)
* (Haba) New function: deleteMessage. Update version lib node-telegram-bot-api

## 1.0.6 (2017-07-19)
* (Haba) Fix an incorrect order of writing variables

## 1.0.5 (2017-07-18)
* (Haba) inline keyboard and new functions: answerCallbackQuery, editMessageText, editMessageReplyMarkup

## 1.0.4 (2017-06-22)
* (dwm) Fix longitude and latitude

## 1.0.3 (2017-05-24)
* (bluefox) Fix position message

## 1.0.2 (2017-01-13)
* (bluefox) show only installed instances in blockly

## 1.0.1 (2016-11-04)
* (bluefox) Show user name in error message

## 1.0.0 (2016-10-31)
* (bluefox) server mode with web hooks

## 0.4.4 (2016-10-12)
* (bluefox) support of blockly

## 0.4.3 (2016-08-28)
* (bluefox) filter out double messages

## 0.4.2 (2016-08-22)
* (bluefox) translations
* (bluefox) configurable restarting/started texts

## 0.4.1 (2016-07-29)
* (bluefox) response to chatId and not to userId
* (bluefox) cut messages with @
* (bluefox) add new states: requestChatId and requestUserId

## 0.4.0 (2016-07-21)
* (bluefox) allow sending of messages to chats via chat-ID
* (bluefox) support of video(mp4), audio, document, location, sticker, action

## 0.3.0 (2016-05-31)
* (bluefox) restart connection every hour

## 0.2.4 (2016-05-08)
* (bluefox) replace "_" with " " when sending to text2command

## 0.2.3 (2016-05-04)
* (bluefox) replace "/" with "#" when sending to text2command

## 0.2.2 (2016-04-14)
* (Jonas) fix unload

## 0.2.1 (2016-04-13)
* (Jonas) fix configuration and send to more than one user

## 0.2.0 (2016-04-12)
* (bluefox) add send photo possibility

## 0.1.0 (2016-02-20)
* (bluefox) fix double responses.
* (bluefox) inform about new start

## 0.0.2 (2016-02-15)
* (bluefox) fix error with sendTo

## 0.0.1 (2016-02-13)
* (bluefox) initial commit
