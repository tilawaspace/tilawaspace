package com.tilawaspace.app

import android.app.Activity
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import kotlinx.coroutines.tasks.await

/**
 * Google sign-in inside the app. Google does not allow its sign-in page inside a WebView, so the
 * account is chosen natively (Credential Manager) and exchanged for a Firebase ID token, the same
 * token the website gets from its Google popup; the site then signs in with /auth/google.
 */
object GoogleAuth {
    suspend fun idToken(activity: Activity): Result<String> = runCatching {
        if (FirebaseApp.getApps(activity).isEmpty()) error("unavailable")
        // Web OAuth client of the Firebase project (generated from google-services.json).
        val resId = activity.resources.getIdentifier("default_web_client_id", "string", activity.packageName)
        if (resId == 0) error("unavailable")
        val option = GetSignInWithGoogleOption.Builder(activity.getString(resId)).build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        val response = try {
            CredentialManager.create(activity).getCredential(activity, request)
        } catch (e: GetCredentialCancellationException) {
            error("cancelled")
        }
        val credential = response.credential
        if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) error("failed")
        val google = GoogleIdTokenCredential.createFrom(credential.data)
        val auth = FirebaseAuth.getInstance()
        val user = auth.signInWithCredential(GoogleAuthProvider.getCredential(google.idToken, null)).await().user ?: error("failed")
        val token = user.getIdToken(true).await().token ?: error("failed")
        // TilawaSpace keeps its own session; the Firebase one is not needed afterwards.
        auth.signOut()
        token
    }
}
