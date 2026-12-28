# Where early access sign-ups and feedback go

Both forms on the website post to our own API routes:

- `/early-access` form → `POST /api/early-access`
- 💬 Feedback button inside ABITA → `POST /api/feedback`

The routes check the input and forward it to **one Google Apps Script web app**. That script:

1. adds a row to a **Google Sheet you own** (tab "Early access" or "Feedback"),
2. emails you a notification for each new sign-up or piece of feedback,
3. sends the **welcome email** to people who join early access.

No new paid service, and the data stays in your Google account.

Until it is set up: on your computer (`npm run dev`) submissions are printed in the terminal and the form says
"You're in!". On the live site, the form says it couldn't send and shows the contact email.

---

## Set-up (about 10 minutes, once)

1. **Create the sheet.** In Google Drive, create a new Google Sheet called `ABITA forms`.
2. **Open the script editor.** In the sheet: **Extensions → Apps Script**. Delete what's there and paste the script
   below. Save.
3. **Who gets notifications** is set at the top of the script (`NOTIFY_EMAIL`). Change it there if needed.
   *Optional extra lock:* in **Project Settings (⚙️) → Script properties**, add `SECRET` = a long random password, and
   add the same value in Vercel as `ABITA_FORMS_SECRET`. Without it, the private web app link is the only key.
4. **Deploy.** **Deploy → New deployment → Select type: Web app.**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, allow the permissions Google asks for (it needs to edit the sheet and send email as you),
     and copy the **Web app URL**.
5. **Tell the website.** In Vercel: **Project → Settings → Environment Variables**, add:
   - `ABITA_FORMS_WEBHOOK_URL` = the Web app URL from step 4
   - `ABITA_FORMS_SECRET` = only if you set the optional `SECRET` in step 3

   Then redeploy. (For local testing, add the same two lines to `.env.local`.)
6. **Test.** Join early access with your own email: a row should appear in the sheet, you should get a notification,
   and the welcome email should arrive.

If you change the script later: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (the URL stays the
same).

**Sending limits:** Google lets a script send about 100 emails a day from a personal Gmail account, and about 1,500 a
day from Google Workspace. That's plenty for early access; if you outgrow it, move the welcome email to an email
service.

---

## The script

```javascript
// ABITA forms: early access sign-ups and in-app feedback.
// Receives JSON from abita.app, stores it in this sheet, notifies the team and sends the welcome email.

// Who gets a notification for each sign-up and each piece of feedback.
const NOTIFY_EMAIL = 'omar.afzal@planetbeyond.co.uk';

const TABS = {
  'early-access': {
    name: 'Early access',
    columns: ['submittedAt', 'name', 'email', 'role', 'ages', 'school', 'country', 'updates'],
  },
  feedback: {
    name: 'Feedback',
    columns: ['submittedAt', 'who', 'feeling', 'message', 'where'],
  },
};

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad-json' });
  }
  // Optional extra lock: set a SECRET script property and the same value as ABITA_FORMS_SECRET in Vercel.
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!data || (secret && data.secret !== secret)) return reply({ ok: false, error: 'forbidden' });

  const tab = TABS[data.kind];
  if (!tab) return reply({ ok: false, error: 'unknown-kind' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getTab(tab);
    sheet.appendRow(tab.columns.map((c) => safe(data[c])));
  } finally {
    lock.releaseLock();
  }

  const notify = NOTIFY_EMAIL;
  if (data.kind === 'early-access') {
    sendWelcome(data);
    if (notify) {
      MailApp.sendEmail(notify, `New early access: ${data.name} (${data.role}, ${data.country})`,
        tab.columns.map((c) => `${c}: ${data[c] || ''}`).join('\n'));
    }
  } else if (notify) {
    MailApp.sendEmail(notify, `ABITA feedback from a ${data.who}${data.feeling ? ' (' + data.feeling + ')' : ''}`,
      `${data.message}\n\nWhere: ${data.where || ''}\nWhen: ${data.submittedAt}`);
  }
  return reply({ ok: true });
}

function getTab(tab) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(tab.name);
  if (!sheet) {
    sheet = book.insertSheet(tab.name);
    sheet.appendRow(tab.columns);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Stops a cell from being read as a spreadsheet formula.
function safe(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sendWelcome(d) {
  const first = String(d.name || '').split(' ')[0] || 'there';
  const school = d.role === 'teacher' || d.role === 'school-leader';
  const subject = 'Welcome to ABITA early access 🤖';
  const text = [
    `Hi ${first},`,
    '',
    'Thank you for joining ABITA early access. We’re really glad you’re here.',
    '',
    'ABITA helps children understand AI by building it: they prepare data, train models, test them and fix their mistakes, with no coding needed.',
    '',
    'How to start:',
    '1. Open ABITA: https://abita.app/dataset-builder (no account or sign-up needed)',
    '2. Follow the short Getting Started tour.',
    '3. Open the first chapter and follow its steps: learn the idea, build it in a guided lab, then try a challenge on your own.',
    '',
    school
      ? 'Using ABITA with a class? Reply to this email and we’ll set up a short onboarding call for your teachers.'
      : 'Tip: sit with your child for the first lab. After that, most children happily carry on by themselves.',
    '',
    'Inside ABITA, the 💬 Feedback button (top right) sends a message straight to us. We read every one.',
    '',
    'Questions? Just reply to this email.',
    '',
    'With gratitude,',
    'Omar Afzal & Ahmer Mumtaz',
    'Co-creators of ABITA',
  ].join('\n');
  MailApp.sendEmail({ to: d.email, subject: subject, body: text, name: 'ABITA' });
}
```

---

## What we keep, and our promises

The privacy page (`/privacy`) describes exactly this set-up. If anything changes (a new tool, analytics, accounts),
update `src/app/privacy/page.tsx` **first**.
