<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Staff · {{ config('concert.name') }}</title>
    <style>
        :root { --violet:#7c3aed; --pink:#db2777; --night:#1e1b4b; --ink:#0f172a; --muted:#64748b; --line:#e2e8f0; --bg:#0f0a24; --danger:#dc2626; --success:#16a34a; }
        * { box-sizing: border-box; }
        body { margin:0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color:var(--ink);
               background: radial-gradient(700px 420px at 15% -5%, rgba(124,58,237,.55), transparent 65%), var(--bg); min-height:100vh; padding:32px 16px; }
        .box { background:#fff; border-radius:16px; box-shadow:0 30px 70px -15px rgba(0,0,0,.55); padding:24px; max-width:1100px; margin:0 auto; }
        h1 { margin:0 0 4px; font-size:22px; }
        .sub { color:var(--muted); font-size:14px; margin:0 0 18px; }
        #login { max-width:360px; margin:8vh auto 0; }
        label { display:block; font-size:13px; font-weight:600; margin:12px 0 6px; }
        input { width:100%; padding:11px 12px; border:1px solid var(--line); border-radius:10px; font-size:15px; }
        button { cursor:pointer; border:0; border-radius:10px; padding:11px 16px; font-size:15px; font-weight:600; color:#fff;
                 background:linear-gradient(135deg, var(--violet), var(--pink)); }
        #login button { width:100%; margin-top:18px; }
        button.ghost { background:#fff; color:var(--ink); border:1px solid var(--line); padding:8px 12px; font-size:14px; }
        .err { color:var(--danger); font-size:14px; margin-top:12px; min-height:18px; }
        .bar { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:16px; }
        .live { font-size:13px; font-weight:600; }
        .live::before { content:''; display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:6px; background:#94a3b8; }
        .live.on::before { background:var(--success); }
        .wrapper { overflow-x:auto; }
        table { width:100%; border-collapse:collapse; font-size:14px; }
        th, td { text-align:left; padding:10px 12px; border-bottom:1px solid var(--line); white-space:nowrap; }
        th { font-size:12px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
        tr.fresh td { animation: flash 2.5s ease; }
        @keyframes flash { from { background:#ede9fe; } to { background:transparent; } }
        .pill { padding:3px 9px; border-radius:999px; font-size:12px; font-weight:600; }
        .pill.yes { background:#dcfce7; color:#166534; }
        .pill.no { background:#fef3c7; color:#92400e; }
        .hide { display:none !important; }
        a.nav { color:var(--violet); font-weight:600; font-size:14px; text-decoration:none; }
        a.nav:hover { text-decoration:underline; }
        .links { margin-top:22px; padding-top:18px; border-top:1px solid var(--line); text-align:center; }
        .links p { margin:0 0 10px; color:var(--muted); font-size:14px; }
        a.big { display:block; padding:12px 16px; border-radius:10px; font-size:15px; font-weight:600; text-decoration:none; text-align:center;
                color:var(--violet); border:2px solid var(--violet); }
        a.big:hover { background:#f5f3ff; }
    </style>
</head>
<body>
    <div id="login" class="box">
        <h1>Log in or sign up</h1>
        <p class="sub">{{ config('concert.name') }} bookings</p>
        <form id="login-form">
            <label for="email">Email</label>
            <input id="email" type="email" autocomplete="username" required>
            <label for="password">Password</label>
            <input id="password" type="password" autocomplete="current-password" minlength="6" required>
            <button type="submit">Log in</button>
            <button id="signup" class="ghost" type="button" style="width:100%;margin-top:10px">Create account</button>
            <div id="login-error" class="err"></div>
        </form>
        <div class="links">
            <p>Just want to buy tickets? No account needed.</p>
            <a class="big" href="{{ route('booking.create') }}">Book tickets &rarr;</a>
        </div>
    </div>

    <div id="dash" class="box hide">
        <div class="bar">
            <div>
                <h1>Bookings</h1>
                <p class="sub" id="who"></p>
            </div>
            <div>
                <a class="nav" href="{{ route('booking.create') }}">Book tickets &rarr;</a>
                <span id="live" class="live" style="margin-left:12px">Connecting…</span>
                <button id="logout" class="ghost" type="button" style="margin-left:12px">Log out</button>
            </div>
        </div>
        <div class="wrapper">
            <table>
                <thead>
                    <tr><th>Code</th><th>Name</th><th>Email</th><th>Phone</th><th>Ticket</th><th>Qty</th><th>Total</th><th>Status</th><th>Created</th></tr>
                </thead>
                <tbody id="rows"></tbody>
            </table>
        </div>
        <p class="sub" id="empty" style="margin-top:16px">No bookings yet.</p>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
    <script>
        const TICKETS = @json(collect(config('concert.tickets'))->map(fn ($t) => $t['label']));
        const db = supabase.createClient(@json(config('supabase.url')), @json(config('supabase.publishable_key')));

        const $ = id => document.getElementById(id);
        const bookings = new Map();
        let channel = null;

        const rupiah = n => 'Rp ' + Number(n).toLocaleString('id-ID');
        const cell = (tr, text) => { const td = document.createElement('td'); td.textContent = text; tr.appendChild(td); return td; };

        function render(freshId) {
            const body = $('rows');
            body.replaceChildren();
            const list = [...bookings.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
            $('empty').classList.toggle('hide', list.length > 0);
            for (const b of list) {
                const tr = document.createElement('tr');
                if (b.id === freshId) tr.className = 'fresh';
                cell(tr, b.booking_code); cell(tr, b.full_name); cell(tr, b.email); cell(tr, b.phone);
                cell(tr, TICKETS[b.ticket_type] ?? b.ticket_type); cell(tr, b.quantity); cell(tr, rupiah(b.total_price));
                const pill = document.createElement('span');
                pill.className = 'pill ' + (b.confirmed_at ? 'yes' : 'no');
                pill.textContent = b.confirmed_at ? 'Confirmed' : 'Pending';
                cell(tr, '').appendChild(pill);
                cell(tr, new Date(b.created_at).toLocaleString());
                body.appendChild(tr);
            }
        }

        async function load() {
            const { data, error } = await db.from('ticket_bookings').select('*').order('created_at', { ascending: false });
            if (error) { $('empty').textContent = 'Could not load bookings: ' + error.message; return; }
            bookings.clear();
            data.forEach(b => bookings.set(b.id, b));
            render();
        }

        function subscribe() {
            channel = db.channel('bookings')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'ticket_bookings' }, payload => {
                    if (payload.eventType === 'DELETE') bookings.delete(payload.old.id);
                    else bookings.set(payload.new.id, payload.new);
                    render(payload.eventType === 'INSERT' ? payload.new.id : null);
                })
                .subscribe(status => {
                    const live = $('live');
                    live.classList.toggle('on', status === 'SUBSCRIBED');
                    live.textContent = status === 'SUBSCRIBED' ? 'Live' : 'Reconnecting…';
                });
        }

        let currentUser = null;
        async function show(session) {
            const uid = session ? session.user.id : null;
            if (uid && uid === currentUser) return;   // Supabase re-fires SIGNED_IN on tab focus
            currentUser = uid;
            $('login').classList.toggle('hide', !!session);
            $('dash').classList.toggle('hide', !session);
            if (channel) { await db.removeChannel(channel); channel = null; }
            if (!session) { bookings.clear(); return; }
            $('who').textContent = 'Logged in as ' + session.user.email;
            await load();
            subscribe();
        }

        $('login-form').addEventListener('submit', async e => {
            e.preventDefault();
            $('login-error').textContent = '';
            const { error } = await db.auth.signInWithPassword({ email: $('email').value, password: $('password').value });
            if (error) {
                $('login-error').textContent =
                    error.message === 'Invalid login credentials' ? 'Wrong email or password. New here? Press Create account.' :
                    error.message === 'Email not confirmed' ? 'This email was never confirmed. Try a different email address.' :
                    error.message;
            }
            $('password').value = '';
        });
        $('signup').addEventListener('click', async () => {
            const form = $('login-form');
            if (!form.reportValidity()) return;
            const msg = $('login-error');
            msg.style.color = '';
            msg.textContent = '';
            const { data, error } = await db.auth.signUp({ email: $('email').value, password: $('password').value });
            if (error) { msg.textContent = error.message; return; }
            if (!data.session) {   // Supabase is still set to "Confirm email"
                msg.textContent = 'Account created, but Supabase wants it confirmed by email first. Switch off "Confirm email" in Authentication > Sign In / Providers, then register with a new email.';
            }
            $('password').value = '';
        });
        $('logout').addEventListener('click', () => db.auth.signOut());

        // Fires on page load with the saved session, and again on login/logout
        db.auth.onAuthStateChange((event, session) => {
            if (event === 'TOKEN_REFRESHED') return;
            setTimeout(() => show(session), 0);
        });
    </script>
</body>
</html>
