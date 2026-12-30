# Publish your app for your customers, by talking to Claude

> **Enabled per account, on request to Support.** These are four separate things: opening the app to your customers, letting them sign in with a code sent to their email, the public page and your domain. En español: [publicar-para-tus-clientes.md](publicar-para-tus-clientes.md).

The example is a music school. By the end, your team runs the classes and each student opens the app on their phone, sees **only their own classes**, says whether they are coming and asks for another one. It works the same way for a workshop, a gym or a beauty salon.

## Who does what

| You | Claude | Meteor |
|---|---|---|
| Say what you need and what a customer may see | Builds the app and tests it | Stores the data, lets each person in and keeps their data apart |
| Approve, open and close it | Never publishes on its own | Sends the sign-in codes |

## Before you start

- Have your test account ready and Claude connected to `meteor-apps`. The page where you installed it explains how.
- Ask Support to enable apps for customers in your account. Ask about whatever else yours uses: saving and changing data, alerts, bookings and approvals are enabled per account.
- Have the address of your **privacy notice** ready: the page where you explain how you handle information. The app cannot be opened without it.
- **Adults only.** No app stores data about minors or health, ID numbers or cards.

## 1 · Ask Claude for the app

> Use meteor-apps and start from the academy example. It is called “Corchea” and has four rooms. My team creates classes, enrolls students and takes attendance. Later, each student will sign in to see their own classes. The app is in English. Show me what it will store before you build it.

Read the list of what it stores. If there is something you do not need, ask Claude to remove it. Tell it the names of your rooms too.

## 2 · Ask for your customers' screen

> Now the student's side. When a student opens it, they see only their upcoming classes: day, time and room. They can answer “I'm coming” or “I can't”, and ask for a class with a short text. They do not see other students or the team's attendance list. Make it for phones. When my team enrolls someone or cancels a class, someone taps a button to show it to the students.

Then ask for the test that matters:

> Test it as if a student had opened it and show me the picture. Check that they cannot read another student's data or change the time of their class.

**Who sees what in this app:**

| | Your team | The student |
|---|---|---|
| Every class, attendance and seats | Yes | No |
| Their own classes | Yes | Yes, and they answer whether they are coming |
| What they asked for | Yes, and they mark it as done or not possible | Yes, only their own, with that answer |
| Prices | They change them | Only if you turn on the public page |

Meteor does not hand one student another student's data, even if the app asks for it by mistake.

## 3 · Test it and approve it

1. Once Claude tells you what data it asks for, tell it to send the app for review. Switch to the test account, activate it under **Company › Apps in review** and open it from the menu. Create a class and enroll a made-up contact.
2. At the top you will see that students cannot see the latest changes. Tap it and show them. It covers the day you are looking at: if you changed three days, do it on each one. **Until you do, the student does not see the change.** They get no message. It is a button in the app: if Claude gave it another name, ask which one.
3. If everything looks right, switch to your company's account. Go to **Company › Apps in review**, read what data it asks for, then approve and activate it.

Approving it does **not** open it to your customers.

## 4 · Open it to your customers

In **Apps in review**, next to the app, tap **Customers**.

1. Turn on “Open to your customers”.
2. Under “What they can see and do”, select their classes and their requests. They do not see what you leave unchecked.
3. Selecting something lets them **only look at it**. So they can answer and ask:
   - Under their classes, select “They can change their own” and, on the answer field, “Writes it”.
   - Under their requests, select “They can create a new one” and, on the text and the day, “Writes it”.
   - Not sure which field is which? Ask Claude: “Tell me what to select under Customers, field by field”.
4. Enter the address of your privacy notice and tap “Save”.
5. Once saved, **“How they sign in”** appears right there. If it does not, your account only has sign-in by link: ask Support for the codes. Choose one:

| Option | Who it is for |
|---|---|
| **Only with the link you give them** | A few customers. In each contact's record you tap “Create link”, copy it and send it. Their access lasts 72 hours, or whatever you set in “Hours each link lasts”, and ends after a day without opening the app: then you send another one |
| **Also on their own, if they are already your contacts** | The usual choice, and the right one if they come back every week. They type their email and get a code. They stay in for up to 30 days, or 7 without opening it. It has to be the email in their record |
| **Also on their own, and anyone can sign in** | To welcome new people. Each one becomes your contact, up to 100 a day. Only the account owner can choose this |

**Where do they type their email?** At your app's address, the same one for all your customers. It contains `metapps.app`, or it is your own domain if you connect it in step 6. In your company's account, once you choose one of the last two options, it appears below “How they sign in” with a “Copy address” button. Do not use the address Claude gives you: that one belongs to the test account, and it is different.

The code is always requested on a Meteor screen. **Your app never asks for emails, passwords or codes.** If Claude suggests a password sign-in, say no.

**Try it yourself:** create a contact with an email of yours, enroll it in a class, show the change to students and sign in from your phone. Say you are coming, ask for a class and check that your team sees both. Only then tell your customers.

## 5 · Show your prices without signing in (optional)

> Add a prices section and declare what the public page may show: prices and upcoming classes. Nothing about students or teachers.

Approve the new version and tap **Public page**.

1. Under “What is shown”, select the prices and, below them, also the amount and the detail: selecting something only includes its name and date. Select the classes and, if you want to show how many seats each one has, the seats field. Leave “Only what is coming, from today” on.
2. Write the title and tap “See how it looks”. Check it under “This is what a stranger will see”: no text should include a person's name, such as “Ana's class”.
3. Tap “Publish exactly this”. The account owner does it the first time and whenever you change what is shown.

The page lives at your app's address, without `/__meteor/cliente/`, with a button for your customers to sign in, if they use codes. It does not use your app's design: Meteor builds it.

The texts Meteor adds to that page, such as dates and buttons, come out in Spanish.

## 6 · Use your domain (optional)

Your domain opens everything in one place: visitors see the public page, if you published it, and your customers sign in right there.

**Do they use codes?** Before connecting it, write to Support and wait for their answer: your domain has to be added to the anti-robot check. Without that, if anyone can sign in, nobody gets the code, not even your existing customers. If only your contacts can sign in, some of them will not be able to ask for it. And the previous address takes them to your domain, so they cannot get in that way either.

Tap **Use my domain** and enter, for example, `classes.yourcompany.com`. Tap “Continue”, copy the two records to the place where you bought the domain and tap “Verify”. The security padlock usually takes a few minutes. Do not delete either one: if one is missing, the app stops opening there.

## How many customers fit

The plans keep their Spanish names.

| | Taller | Estudio | Oficina |
|---|---|---|---|
| Customers per app | 20 | 100 | 500 |
| Sign-in codes a month, across the account | 400 | 2,000 | 10,000 |

- **No room for more customers:** those who already sign in keep signing in. A new person reads that your company has reached the customer limit for that app. Remove access for someone who no longer comes, or change your plan.
- **No codes left:** whoever is in stays in until their access expires, and you send the others a link. We let you know earlier, at 80%.
- **New people:** those who are not your contacts can use at most half of the month's codes. The other half is kept for your customers.
- **In the test account,** each app takes up to 10 customers.

## Day to day

- **You changed the app:** once you approve the new version, your customers get it. Try it first in the test account. If it brings new data for them, they do not see it until you select it under “Customers” and save. If Meteor could not check all of it, nobody can sign in until you look at it and save there. If what the public page shows changed, publish it again.
- **A student asks for a class:** your team sees it at the top, with everything pending. Give them the seat first, then mark it as done.
- **Someone leaves:** “Remove access”. They stop seeing the app right then; what they saved is kept.
- **Something went wrong:** under “Customers”, turn off “Open to your customers”, tap “Save” and confirm with “Close to customers”. Everyone is signed out at once and nothing is deleted. Then tell Support.

## What it does not do yet

- **It does not notify the student** when you change a class: they see it when they open the app.
- **Students cannot take a seat on their own.** They ask, and your team enrolls them.
- **It does not take payments.** Prices are shown; you charge the way you do today.
