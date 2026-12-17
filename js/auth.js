import { supabase } from './supabase.js?v=202612171602';

// Resolve with the session, or send the visitor to the login page.
export async function requireAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        const next = location.pathname.split('/').pop() + location.search;
        location.replace('login.html?next=' + encodeURIComponent(next || 'index.html'));
        // Never resolve: the page is navigating away.
        return new Promise(() => {});
    }
    document.body.classList.remove('auth-pending');
    return session;
}

export async function signOut() {
    await supabase.auth.signOut();
    location.replace('login.html');
}

// Keep other tabs in sync: signing out anywhere sends this tab to login.
supabase.auth.onAuthStateChange(event => {
    if (event === 'SIGNED_OUT' && !location.pathname.endsWith('login.html')) {
        location.replace('login.html');
    }
});
