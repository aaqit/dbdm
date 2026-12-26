/* =========================================================================
   Firebase Auth — Sirf Login / Logout (koi public Signup nahi)
   Naye users sirf Admin "Users & Roles" screen se bana sakta hai.
   ========================================================================= */

window.DBM = window.DBM || {};

(function () {
  const auth = firebase.auth();
  const db = firebase.database();

  // ---------- Friendly error messages ----------
  window.dbmAuthError = function (err) {
    const code = (err && err.code) || "";
    const map = {
      "auth/invalid-credential": "Galat email ya password.",
      "auth/wrong-password": "Galat password.",
      "auth/user-not-found": "Is email se koi account nahi mila.",
      "auth/invalid-email": "Email address sahi nahi hai.",
      "auth/user-disabled": "Yeh account disable ho chuka hai.",
      "auth/too-many-requests": "Bohat zyada galat attempts. Thodi der baad try karein.",
      "auth/email-already-in-use": "Yeh email pehle se registered hai.",
      "auth/weak-password": "Password kamzor hai (kam se kam 6 characters).",
      "auth/network-request-failed": "Internet connection check karein.",
      "auth/requires-recent-login": "Session purani ho gayi hai, dobara login karein.",
      "auth/operation-not-allowed": "Firebase Console me Email/Password sign-in enable karein."
    };
    return map[code] || (err && err.message) || "Kuch masla ho gaya.";
  };

  // ---------- Login ----------
  window.dbmLogin = async function (email, password) {
    const cred = await auth.signInWithEmailAndPassword(email, password);
    return cred.user;
  };

  // ---------- Logout ----------
  window.dbmLogout = async function () {
    await auth.signOut();
  };

  // ---------- Auth State Listener ----------
  window.dbmOnAuth = function (onLogin, onLogout) {
    let pendingNotice = "";

    auth.onAuthStateChanged(async (user) => {
      if (user) {
        try {
          // Profile Firebase RTDB se load karein
          const snap = await db.ref("users/" + user.uid).once("value");
          const data = snap.val();

          if (!data) {
            pendingNotice = "Aapka account profile Firebase me nahi mila. Admin se rabta karein.";
            await auth.signOut();
            return;
          }
          if (data.active === false) {
            pendingNotice = "Yeh account Admin ne disable kar diya hai.";
            await auth.signOut();
            return;
          }

          const userInfo = {
            uid: user.uid,
            email: user.email,
            username: data.username || (user.email || "").split("@")[0],
            fullName: data.fullName || user.email,
            role: data.role || "region",
            region: data.region || null,
            active: true
          };

          // app.js ke API.user ko set karein taake role-based UI kaam kare
          if (window.DBM && window.DBM.API) {
            window.DBM.API.user = userInfo;
            window.DBM.API.setToken(user.uid);
          }

          // Last login time update (best effort)
          db.ref("users/" + user.uid + "/lastLoginAt")
            .set(new Date().toISOString())
            .catch(() => {});

          if (typeof onLogin === "function") onLogin(userInfo);
        } catch (e) {
          pendingNotice = "Profile load nahi ho paya: " + (e.message || e);
          try { await auth.signOut(); } catch (_) {}
        }
      } else {
        if (window.DBM && window.DBM.API) {
          window.DBM.API.user = null;
          window.DBM.API.setToken("");
        }
        const notice = pendingNotice;
        pendingNotice = "";
        if (typeof onLogout === "function") onLogout(notice);
      }
    });
  };
})();
