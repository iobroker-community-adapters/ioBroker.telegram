/**
 * What telegram reports to the system health of admin (message `getHealth`, `common.supportedMessages.health`): what
 * only the adapter knows. A finding is a condition, not an event: it is reported as long as it is true, and admin
 * drops it when it is no longer reported.
 */

type Languages = 'en' | 'de' | 'ru' | 'pt' | 'nl' | 'fr' | 'it' | 'es' | 'pl' | 'uk' | 'zh-cn';
type Texts = Record<Languages, string>;

/** One finding, as admin wants it */
export interface HealthFinding {
    check: string;
    severity: 'error' | 'warning' | 'info';
    lens?: 'running' | 'config' | 'devices' | 'security' | 'recovery' | 'tidy';
    subject?: string;
    title: Texts;
    message: Texts;
    link?: string;
}

/** A user or a chat that a finding is about */
export interface HealthChat {
    /** The telegram ID */
    id: string;
    /** The name, if known */
    name?: string;
}

/** What the adapter knows, see {@link healthFindings} */
export interface HealthInput {
    /** The times (ms) at which telegram rejected `getUpdates` with 409 (Conflict) */
    pollingConflicts: number[];
    /** Telegram answered 401 (Unauthorized): the token is not accepted */
    tokenRejected: boolean;
    /** The password of the settings, empty if none */
    password: string;
    /** Only the saved users may use the bot */
    doNotAcceptNewUsers: boolean;
    /** The times (ms) of the wrong passwords, per telegram user ID */
    wrongPasswords: Record<string, { name: string; times: number[] }>;
    /** The chats that telegram does not deliver to (403, e.g. the user blocked the bot) */
    blockedChats: HealthChat[];
}

/** Conflicts are counted within this time */
export const POLLING_CONFLICT_WINDOW_MS = 5 * 60_000;
/** More conflicts than the quick retries after a restart: another program polls with the same token */
const POLLING_CONFLICTS_TO_REPORT = 4;
/** Wrong passwords are counted within this time */
export const WRONG_PASSWORD_WINDOW_MS = 24 * 3_600_000;
/** One or two typos are no attack */
const WRONG_PASSWORDS_TO_REPORT = 3;
/** Admin takes at most 20 findings of an instance */
const MAX_FINDINGS = 20;

const LANGUAGES: Languages[] = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];

const TEXTS: Record<string, Texts> = {
    pollingConflictTitle: {
        en: 'Telegram bots used by another program',
        de: 'Telegram-Bots, die ein anderes Programm nutzt',
        ru: 'Telegram-боты, которые использует другая программа',
        pt: 'Bots do Telegram usados por outro programa',
        nl: 'Telegram-bots die een ander programma gebruikt',
        fr: 'Bots Telegram utilisés par un autre programme',
        it: 'Bot di Telegram usati da un altro programma',
        es: 'Bots de Telegram usados por otro programa',
        pl: 'Boty Telegram używane przez inny program',
        uk: 'Telegram-боти, які використовує інша програма',
        'zh-cn': '被其他程序使用的 Telegram 机器人',
    },
    pollingConflict: {
        en: 'Another program fetches the messages of this bot with the same token, e.g. a second ioBroker: Telegram rejects this instance (409 Conflict) and messages get lost. Stop the other program or give each one its own bot',
        de: 'Ein anderes Programm holt die Nachrichten dieses Bots mit demselben Token ab, z. B. ein zweites ioBroker: Telegram weist diese Instanz ab (409 Conflict) und Nachrichten gehen verloren. Das andere Programm beenden oder jedem einen eigenen Bot geben',
        ru: 'Другая программа получает сообщения этого бота с тем же токеном, например второй ioBroker: Telegram отклоняет этот экземпляр (409 Conflict), и сообщения теряются. Остановите другую программу или создайте для каждой свой бот',
        pt: 'Outro programa recebe as mensagens deste bot com o mesmo token, p. ex. um segundo ioBroker: o Telegram rejeita esta instância (409 Conflict) e perdem-se mensagens. Pare o outro programa ou dê a cada um o seu próprio bot',
        nl: 'Een ander programma haalt de berichten van deze bot op met hetzelfde token, bijv. een tweede ioBroker: Telegram weigert deze instantie (409 Conflict) en berichten gaan verloren. Stop het andere programma of geef elk een eigen bot',
        fr: "Un autre programme récupère les messages de ce bot avec le même jeton, p. ex. un second ioBroker : Telegram refuse cette instance (409 Conflict) et des messages se perdent. Arrêtez l'autre programme ou donnez à chacun son propre bot",
        it: "Un altro programma riceve i messaggi di questo bot con lo stesso token, ad es. un secondo ioBroker: Telegram rifiuta questa istanza (409 Conflict) e alcuni messaggi vanno persi. Arresta l'altro programma o assegna a ciascuno un proprio bot",
        es: 'Otro programa recibe los mensajes de este bot con el mismo token, p. ej. un segundo ioBroker: Telegram rechaza esta instancia (409 Conflict) y se pierden mensajes. Detén el otro programa o da a cada uno su propio bot',
        pl: 'Inny program odbiera wiadomości tego bota z tym samym tokenem, np. drugi ioBroker: Telegram odrzuca tę instancję (409 Conflict) i wiadomości giną. Zatrzymaj inny program lub daj każdemu własnego bota',
        uk: 'Інша програма отримує повідомлення цього бота з тим самим токеном, наприклад другий ioBroker: Telegram відхиляє цей екземпляр (409 Conflict), і повідомлення губляться. Зупиніть іншу програму або створіть для кожної власного бота',
        'zh-cn':
            '另一个程序正在用同一个令牌接收此机器人的消息（例如第二个 ioBroker）：Telegram 拒绝此实例（409 Conflict），消息会丢失。请停止另一个程序，或为每个程序创建各自的机器人',
    },
    tokenInvalidTitle: {
        en: 'Bot tokens that Telegram rejects',
        de: 'Bot-Token, die Telegram ablehnt',
        ru: 'Токены ботов, которые отклоняет Telegram',
        pt: 'Tokens de bot que o Telegram rejeita',
        nl: 'Bottokens die Telegram weigert',
        fr: 'Jetons de bot refusés par Telegram',
        it: 'Token di bot rifiutati da Telegram',
        es: 'Tokens de bot que Telegram rechaza',
        pl: 'Tokeny botów odrzucane przez Telegram',
        uk: 'Токени ботів, які відхиляє Telegram',
        'zh-cn': '被 Telegram 拒绝的机器人令牌',
    },
    tokenInvalid: {
        en: 'Telegram does not accept the token of the bot (401 Unauthorized): the bot neither receives nor sends messages. Copy the token from @BotFather into the settings again',
        de: 'Telegram akzeptiert das Token des Bots nicht (401 Unauthorized): Der Bot empfängt und sendet keine Nachrichten. Das Token erneut von @BotFather in die Einstellungen kopieren',
        ru: 'Telegram не принимает токен бота (401 Unauthorized): бот не получает и не отправляет сообщения. Скопируйте токен из @BotFather в настройки ещё раз',
        pt: 'O Telegram não aceita o token do bot (401 Unauthorized): o bot não recebe nem envia mensagens. Copie novamente o token do @BotFather para as definições',
        nl: 'Telegram accepteert het token van de bot niet (401 Unauthorized): de bot ontvangt en verstuurt geen berichten. Kopieer het token opnieuw van @BotFather naar de instellingen',
        fr: "Telegram n'accepte pas le jeton du bot (401 Unauthorized) : le bot ne reçoit ni n'envoie de messages. Copiez à nouveau le jeton de @BotFather dans les paramètres",
        it: 'Telegram non accetta il token del bot (401 Unauthorized): il bot non riceve né invia messaggi. Copia di nuovo il token da @BotFather nelle impostazioni',
        es: 'Telegram no acepta el token del bot (401 Unauthorized): el bot no recibe ni envía mensajes. Copia de nuevo el token de @BotFather en la configuración',
        pl: 'Telegram nie akceptuje tokenu bota (401 Unauthorized): bot nie odbiera ani nie wysyła wiadomości. Skopiuj ponownie token z @BotFather do ustawień',
        uk: 'Telegram не приймає токен бота (401 Unauthorized): бот не отримує і не надсилає повідомлення. Скопіюйте токен із @BotFather у налаштування ще раз',
        'zh-cn':
            'Telegram 不接受此机器人的令牌（401 Unauthorized）：机器人无法接收和发送消息。请从 @BotFather 重新复制令牌到设置中',
    },
    openBotTitle: {
        en: 'Bots that everyone can use',
        de: 'Bots, die jeder nutzen kann',
        ru: 'Боты, которыми может пользоваться любой',
        pt: 'Bots que qualquer pessoa pode usar',
        nl: 'Bots die iedereen kan gebruiken',
        fr: 'Bots que tout le monde peut utiliser',
        it: 'Bot che chiunque può usare',
        es: 'Bots que cualquiera puede usar',
        pl: 'Boty, z których może korzystać każdy',
        uk: 'Боти, якими може користуватися будь-хто',
        'zh-cn': '任何人都能使用的机器人',
    },
    openBot: {
        en: 'Everyone who finds the bot in Telegram can control this ioBroker with it: no password is set and new users are accepted. Set a password, or accept only the saved users',
        de: 'Jeder, der den Bot in Telegram findet, kann damit dieses ioBroker steuern: Es ist kein Passwort gesetzt und neue Benutzer werden angenommen. Ein Passwort setzen oder nur die gespeicherten Benutzer zulassen',
        ru: 'Любой, кто найдёт бота в Telegram, может управлять с его помощью этим ioBroker: пароль не задан, и новые пользователи принимаются. Задайте пароль или разрешите только сохранённых пользователей',
        pt: 'Qualquer pessoa que encontre o bot no Telegram pode controlar este ioBroker com ele: não há palavra-passe e são aceites novos utilizadores. Defina uma palavra-passe ou aceite apenas os utilizadores guardados',
        nl: 'Iedereen die de bot in Telegram vindt, kan er deze ioBroker mee bedienen: er is geen wachtwoord ingesteld en nieuwe gebruikers worden geaccepteerd. Stel een wachtwoord in of sta alleen de opgeslagen gebruikers toe',
        fr: "Toute personne qui trouve le bot dans Telegram peut piloter cet ioBroker avec lui : aucun mot de passe n'est défini et les nouveaux utilisateurs sont acceptés. Définissez un mot de passe ou n'acceptez que les utilisateurs enregistrés",
        it: 'Chiunque trovi il bot in Telegram può controllare questo ioBroker: non è impostata alcuna password e i nuovi utenti vengono accettati. Imposta una password o accetta solo gli utenti salvati',
        es: 'Cualquiera que encuentre el bot en Telegram puede controlar este ioBroker con él: no hay contraseña y se aceptan usuarios nuevos. Establece una contraseña o acepta solo los usuarios guardados',
        pl: 'Każdy, kto znajdzie bota w Telegramie, może za jego pomocą sterować tym ioBrokerem: nie ustawiono hasła, a nowi użytkownicy są akceptowani. Ustaw hasło lub dopuszczaj tylko zapisanych użytkowników',
        uk: 'Будь-хто, хто знайде бота в Telegram, може керувати з його допомогою цим ioBroker: пароль не задано, і нові користувачі приймаються. Задайте пароль або дозвольте лише збережених користувачів',
        'zh-cn':
            '任何在 Telegram 中找到此机器人的人都能用它控制这个 ioBroker：未设置密码，且接受新用户。请设置密码，或只允许已保存的用户',
    },
    passwordAttemptsTitle: {
        en: 'Wrong passwords sent to the bot',
        de: 'Falsche Passwörter an den Bot',
        ru: 'Неверные пароли, отправленные боту',
        pt: 'Palavras-passe erradas enviadas ao bot',
        nl: 'Verkeerde wachtwoorden naar de bot',
        fr: 'Mots de passe erronés envoyés au bot',
        it: 'Password errate inviate al bot',
        es: 'Contraseñas incorrectas enviadas al bot',
        pl: 'Błędne hasła wysłane do bota',
        uk: 'Неправильні паролі, надіслані боту',
        'zh-cn': '发送给机器人的错误密码',
    },
    passwordAttempts: {
        en: 'Wrong passwords from %s in the last 24 hours: %s. If you do not know this user, choose a stronger password',
        de: 'Falsche Passwörter von %s in den letzten 24 Stunden: %s. Wenn Sie diesen Benutzer nicht kennen, ein stärkeres Passwort wählen',
        ru: 'Неверных паролей от %s за последние 24 часа: %s. Если вы не знаете этого пользователя, выберите более надёжный пароль',
        pt: 'Palavras-passe erradas de %s nas últimas 24 horas: %s. Se não conhece este utilizador, escolha uma palavra-passe mais forte',
        nl: 'Verkeerde wachtwoorden van %s in de afgelopen 24 uur: %s. Kent u deze gebruiker niet, kies dan een sterker wachtwoord',
        fr: 'Mots de passe erronés de %s au cours des dernières 24 heures : %s. Si vous ne connaissez pas cet utilisateur, choisissez un mot de passe plus fort',
        it: 'Password errate da %s nelle ultime 24 ore: %s. Se non conosci questo utente, scegli una password più sicura',
        es: 'Contraseñas incorrectas de %s en las últimas 24 horas: %s. Si no conoces a este usuario, elige una contraseña más segura',
        pl: 'Błędne hasła od %s w ciągu ostatnich 24 godzin: %s. Jeśli nie znasz tego użytkownika, wybierz silniejsze hasło',
        uk: 'Неправильних паролів від %s за останні 24 години: %s. Якщо ви не знаєте цього користувача, виберіть надійніший пароль',
        'zh-cn': '过去 24 小时内来自 %s 的错误密码：%s 次。如果您不认识此用户，请选择更安全的密码',
    },
    blockedUsersTitle: {
        en: 'Users and chats that the bot cannot reach',
        de: 'Benutzer und Chats, die der Bot nicht erreicht',
        ru: 'Пользователи и чаты, недоступные боту',
        pt: 'Utilizadores e chats que o bot não alcança',
        nl: 'Gebruikers en chats die de bot niet bereikt',
        fr: "Utilisateurs et discussions que le bot n'atteint pas",
        it: 'Utenti e chat che il bot non raggiunge',
        es: 'Usuarios y chats que el bot no alcanza',
        pl: 'Użytkownicy i czaty, do których bot nie dociera',
        uk: 'Користувачі та чати, до яких бот не може писати',
        'zh-cn': '机器人无法联系的用户和聊天',
    },
    blockedUsers: {
        en: 'Telegram does not deliver messages to %s: the user blocked the bot, or the bot was removed from the chat',
        de: 'Telegram stellt keine Nachrichten an %s zu: Der Benutzer hat den Bot blockiert, oder der Bot wurde aus dem Chat entfernt',
        ru: 'Telegram не доставляет сообщения для %s: пользователь заблокировал бота, или бот был удалён из чата',
        pt: 'O Telegram não entrega mensagens a %s: o utilizador bloqueou o bot ou o bot foi removido do chat',
        nl: 'Telegram bezorgt geen berichten aan %s: de gebruiker heeft de bot geblokkeerd, of de bot is uit de chat verwijderd',
        fr: "Telegram ne remet pas les messages à %s : l'utilisateur a bloqué le bot, ou le bot a été retiré de la discussion",
        it: "Telegram non consegna i messaggi a %s: l'utente ha bloccato il bot, oppure il bot è stato rimosso dalla chat",
        es: 'Telegram no entrega mensajes a %s: el usuario bloqueó el bot o el bot fue eliminado del chat',
        pl: 'Telegram nie dostarcza wiadomości do %s: użytkownik zablokował bota albo bot został usunięty z czatu',
        uk: 'Telegram не доставляє повідомлення для %s: користувач заблокував бота, або бота видалили з чату',
        'zh-cn': 'Telegram 无法将消息送达 %s：用户屏蔽了机器人，或机器人已被移出聊天',
    },
};

/**
 * A text in all languages with the values in place of `%s`, in order
 *
 * @param texts the text with `%s`
 * @param values the values
 */
function fill(texts: Texts, ...values: (string | number)[]): Texts {
    const result = {} as Texts;
    for (const lang of LANGUAGES) {
        let i = 0;
        result[lang] = texts[lang].replace(/%s/g, () => String(values[i++] ?? ''));
    }
    return result;
}

/**
 * How a user or a chat is named in the texts: the name and the ID
 *
 * @param id the telegram ID
 * @param name the name, if known
 */
function who(id: string, name?: string): string {
    const shortName = (name || '').trim().substring(0, 50);
    return shortName ? `"${shortName}" (ID ${id})` : `ID ${id}`;
}

/**
 * The times within the last `windowMs`
 *
 * @param times the times in ms
 * @param windowMs the length of the window
 * @param now the current time, in ms
 */
export function recentTimes(times: number[], windowMs: number, now: number = Date.now()): number[] {
    return times.filter(time => now - time < windowMs);
}

/**
 * The findings of the adapter now
 *
 * @param input what the adapter knows
 * @param now the current time, in ms
 */
export function healthFindings(input: HealthInput, now: number = Date.now()): HealthFinding[] {
    const findings: HealthFinding[] = [];
    if (input.tokenRejected) {
        // the settings of the instance: admin links there without a link
        findings.push({
            check: 'tokenInvalid',
            severity: 'error',
            lens: 'config',
            title: TEXTS.tokenInvalidTitle,
            message: TEXTS.tokenInvalid,
        });
    }
    if (recentTimes(input.pollingConflicts, POLLING_CONFLICT_WINDOW_MS, now).length >= POLLING_CONFLICTS_TO_REPORT) {
        findings.push({
            check: 'pollingConflict',
            severity: 'error',
            lens: 'running',
            title: TEXTS.pollingConflictTitle,
            message: TEXTS.pollingConflict,
        });
    }
    if (!input.password && !input.doNotAcceptNewUsers) {
        findings.push({
            check: 'openBot',
            severity: 'warning',
            lens: 'security',
            title: TEXTS.openBotTitle,
            message: TEXTS.openBot,
        });
    }
    for (const [id, { name, times }] of Object.entries(input.wrongPasswords)) {
        const count = recentTimes(times, WRONG_PASSWORD_WINDOW_MS, now).length;
        if (count >= WRONG_PASSWORDS_TO_REPORT) {
            findings.push({
                check: 'passwordAttempts',
                severity: 'warning',
                lens: 'security',
                subject: id,
                title: TEXTS.passwordAttemptsTitle,
                message: fill(TEXTS.passwordAttempts, who(id, name), count),
            });
        }
    }
    for (const chat of input.blockedChats) {
        findings.push({
            check: 'blockedUsers',
            severity: 'info',
            lens: 'tidy',
            subject: chat.id,
            title: TEXTS.blockedUsersTitle,
            message: fill(TEXTS.blockedUsers, who(chat.id, chat.name)),
        });
    }
    return findings.slice(0, MAX_FINDINGS);
}
