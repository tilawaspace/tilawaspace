package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.DropdownMenu
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import com.tilawaspace.app.GoogleAuth
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.NotificationPrefs
import com.tilawaspace.app.data.body
import com.tilawaspace.app.data.changePassword
import com.tilawaspace.app.data.contact
import com.tilawaspace.app.data.deleteAccount
import com.tilawaspace.app.data.forgotPassword
import com.tilawaspace.app.data.linkGoogle
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.data.requestVerification
import com.tilawaspace.app.data.resetPassword
import com.tilawaspace.app.data.saveTeacherProfile
import com.tilawaspace.app.data.stopTeaching
import com.tilawaspace.app.data.unlinkGoogle
import com.tilawaspace.app.data.updateMe
import com.tilawaspace.app.data.saveInstitution
import com.tilawaspace.app.data.updatePrefs
import com.tilawaspace.app.data.verificationRequests
import com.tilawaspace.app.imageToJpeg
import io.github.vinceglb.filekit.compose.rememberFilePickerLauncher
import io.github.vinceglb.filekit.core.PickerMode
import io.github.vinceglb.filekit.core.PickerType
import kotlinx.coroutines.launch

object T4 {
    val editProfile = Str("تعديل الملف الشخصي", "Edit profile")
    val avatar = Str("الصورة الشخصية", "Profile photo")
    val cover = Str("صورة الغلاف", "Cover photo")
    val bio = Str("نبذة", "Bio")
    val country = Str("الدولة/المنطقة", "Country/Region")
    val city = Str("المدينة", "City")
    val gender = Str("الجنس", "Gender")
    val male = Str("ذكر", "Male")
    val female = Str("أنثى", "Female")
    val privateAccount = Str("حساب خاص (منشوراتك للمتابعين فقط)", "Private account (posts for followers only)")
    val whoCanMessage = Str("من يمكنه مراسلتك", "Who can message you")
    val everyone = Str("الجميع", "Everyone")
    val followingOnly = Str("من أتابعهم", "People I follow")
    val nobody = Str("لا أحد", "Nobody")
    val contactEmail = Str("بريد التواصل", "Contact email")
    val contactPhone = Str("هاتف التواصل", "Contact phone")
    val showContact = Str("إظهار وسائل التواصل في ملفي", "Show contact details on my profile")
    val teacherProfile = Str("ملف المعلم", "Teacher profile")
    val becomeTeacher = Str("أنا معلم قرآن", "I teach the Quran")
    val headline = Str("عنوان مختصر", "Headline")
    val experienceYears = Str("سنوات الخبرة", "Years of experience")
    val languages = Str("لغات التدريس (افصل بفاصلة)", "Teaching languages (comma separated)")
    val qualifications = Str("المؤهلات والإجازات", "Qualifications and ijazat")
    val availability = Str("المواعيد المتاحة", "Availability")
    val priceFrom = Str("السعر من", "Price from")
    val priceTo = Str("إلى", "to")
    val currency = Str("العملة", "Currency")
    val stopTeaching = Str("إيقاف ملف المعلم", "Turn off teacher profile")
    val notifSettings = Str("إعدادات الإشعارات", "Notification settings")
    val nSocial = Str("الإعجابات والتعليقات والمتابعات", "Likes, comments and follows")
    val nReviews = Str("التقييمات والتسميع", "Evaluations and reviews")
    val nTeaching = Str("الدروس والطلاب", "Lessons and students")
    val nMessages = Str("الرسائل", "Messages")
    val nPush = Str("إشعارات الهاتف", "Phone notifications")
    val nEmail = Str("البريد الإلكتروني", "Email")
    val nAnnouncements = Str("إعلانات المنصة", "Announcements")
    val security = Str("الأمان وكلمة المرور", "Security and password")
    val currentPassword = Str("كلمة المرور الحالية", "Current password")
    val newPassword = Str("كلمة المرور الجديدة", "New password")
    val changePassword = Str("تغيير كلمة المرور", "Change password")
    val passwordChanged = Str("تم تغيير كلمة المرور", "Password changed")
    val googleAccount = Str("حساب Google", "Google account")
    val linkGoogle = Str("ربط حساب Google", "Link Google account")
    val unlinkGoogle = Str("إلغاء ربط Google", "Unlink Google")
    val linked = Str("مرتبط", "Linked")
    val deleteAccount = Str("حذف الحساب نهائيًا", "Delete account permanently")
    val deleteWarning = Str("سيُحذف حسابك ومنشوراتك ورسائلك وملفاتك نهائيًا ولا يمكن التراجع.", "Your account, posts, messages and files will be deleted forever. This can't be undone.")
    val typeUsername = Str("اكتب اسم المستخدم للتأكيد", "Type your username to confirm")
    val verification = Str("طلب التوثيق", "Verification")
    val verifyAs = Str("التوثيق كـ", "Verify as")
    val individual = Str("فرد", "Individual")
    val verifyDetails = Str("عرّف بنفسك (20 حرفًا على الأقل)", "Tell us about yourself (at least 20 characters)")
    val links = Str("روابط (اختياري)", "Links (optional)")
    val submit = Str("إرسال", "Submit")
    val requestSent = Str("تم إرسال الطلب، سنراجعه قريبًا", "Request sent — we'll review it soon")
    val contactUs = Str("تواصل معنا", "Contact us")
    val name = Str("الاسم", "Name")
    val subject = Str("الموضوع", "Subject")
    val message = Str("الرسالة", "Message")
    val sent = Str("تم الإرسال، شكرًا لك", "Sent — thank you")
    val forgotTitle = Str("استعادة كلمة المرور", "Reset your password")
    val sendCode = Str("أرسل الرمز", "Send code")
    val codeSentTo = Str("أرسلنا رمزًا من 6 أرقام إلى بريدك", "We sent a 6-digit code to your email")
    val resetDone = Str("تم تغيير كلمة المرور، سجّل الدخول", "Password changed — sign in")
    val saved = Str("المحفوظات", "Saved")
    val account = Str("الحساب", "Account")
    val app = Str("التطبيق", "App")
}

private val SUBJECTS = linkedMapOf(
    "GENERAL" to Str("سؤال عام", "General question"), "SUPPORT" to Str("دعم فني", "Technical support"),
    "REPORT" to Str("الإبلاغ عن مشكلة أو إساءة", "Report a problem or abuse"), "TEACHERS" to Str("المعلمون والمراكز", "Teachers & institutions"),
    "PARTNERSHIP" to Str("تعاون / تطوع", "Partnership / volunteering"), "SUGGESTION" to Str("اقتراح", "Suggestion"),
)

/** Picks a photo, re-encodes it and uploads it; calls back with the uploaded URL. */
@Composable
fun rememberImageUpload(onUploaded: (String) -> Unit, onError: (String) -> Unit, onBusy: (Boolean) -> Unit): () -> Unit {
    val scope = rememberCoroutineScope()
    val launcher = rememberFilePickerLauncher(type = PickerType.Image, mode = PickerMode.Single) { f ->
        if (f != null) scope.launch {
            onBusy(true)
            runCatching {
                val jpg = imageToJpeg(f.readBytes()) ?: error("image")
                AppState.api.upload(jpg, "photo.jpg", "image/jpeg").url
            }.onSuccess(onUploaded).onFailure { onError(it.userMessage()) }
            onBusy(false)
        }
    }
    return { launcher.launch() }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EditProfileScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me = AppState.me.collectAsState().value ?: return
    var name by remember { mutableStateOf(me.displayName) }
    var bio by remember { mutableStateOf(me.bio ?: "") }
    var avatar by remember { mutableStateOf(me.avatarUrl) }
    var cover by remember { mutableStateOf(me.coverUrl) }
    var country by remember { mutableStateOf(me.country ?: "") }
    var city by remember { mutableStateOf(me.city ?: "") }
    var gender by remember { mutableStateOf(me.gender) }
    var languages by remember { mutableStateOf(me.languages.joinToString(", ")) }
    var interests by remember { mutableStateOf(me.interests.joinToString(", ")) }
    var isPrivate by remember { mutableStateOf(me.isPrivate) }
    var msgPrivacy by remember { mutableStateOf(me.messagePrivacy ?: "EVERYONE") }
    var cEmail by remember { mutableStateOf(me.contactEmail ?: "") }
    var cPhone by remember { mutableStateOf(me.contactPhone ?: "") }
    var showContact by remember { mutableStateOf(me.showContact) }
    var busy by remember { mutableStateOf(false) }
    var uploading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val pickAvatar = rememberImageUpload({ avatar = it }, { error = it }, { uploading = it })
    val pickCover = rememberImageUpload({ cover = it }, { error = it }, { uploading = it })
    ScreenFrame(title = t(T4.editProfile)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // Cover + avatar, as they appear on the profile.
            Box(Modifier.fillMaxWidth()) {
                Box(Modifier.fillMaxWidth().aspectRatio(3f).clip(RoundedCornerShape(16.dp)).background(Tilawa.colors.brandSoft).clickable { pickCover() }, contentAlignment = Alignment.Center) {
                    if (cover != null) AsyncImage(mediaUrl(cover), null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    Row(Modifier.background(Color.Black.copy(alpha = 0.35f), RoundedCornerShape(50)).padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(PhR.Camera, null, tint = Color.White, modifier = Modifier.size(18.dp)); Text("  " + t(T4.cover), color = Color.White)
                    }
                }
                Box(Modifier.align(Alignment.BottomStart).offset(x = 16.dp, y = 36.dp).clickable { pickAvatar() }) {
                    Box(Modifier.size(88.dp).background(Tilawa.colors.surface, CircleShape).padding(4.dp)) { Avatar(name, avatar, size = 80.dp) }
                    Icon(PhR.Camera, t(T4.avatar), tint = Color.White, modifier = Modifier.align(Alignment.BottomEnd).background(Tilawa.colors.brand, CircleShape).padding(6.dp).size(16.dp))
                }
            }
            Box(Modifier.size(28.dp))
            if (uploading) Text(t(T.uploading), color = Tilawa.colors.muted)
            if (cover != null) TextButton(onClick = { cover = null }) { Text("${t(T.remove)} · ${t(T4.cover)}") }
            OutlinedTextField(name, { name = it.take(80) }, label = { Text(t(T.displayName)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(bio, { bio = it.take(1000) }, label = { Text(t(T4.bio)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 100.dp))
            CountryCityFields(country, city, { country = it }, { city = it })
            if (me.accountType != "INSTITUTION") GenderPicker(gender) { gender = it }
            OutlinedTextField(languages, { languages = it.take(300) }, label = { Text(t(Str("اللغات (افصل بفاصلة)", "Languages (comma separated)"))) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(interests, { interests = it.take(300) }, label = { Text(t(Str("الاهتمامات (افصل بفاصلة)", "Interests (comma separated)"))) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Labeled(t(T4.whoCanMessage)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("EVERYONE" to T4.everyone, "FOLLOWING" to T4.followingOnly, "NOBODY" to T4.nobody).forEach { (k, v) -> FilterChip(msgPrivacy == k, { msgPrivacy = k }, label = { Text(t(v)) }) }
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) { Text(t(T4.privateAccount), Modifier.weight(1f)); AppSwitch(isPrivate, { isPrivate = it }) }
            OutlinedTextField(cEmail, { cEmail = it.take(200) }, label = { Text(t(T4.contactEmail)) }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
            OutlinedTextField(cPhone, { cPhone = it.take(50) }, label = { Text(t(T4.contactPhone)) }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone))
            Row(verticalAlignment = Alignment.CenterVertically) { Text(t(T4.showContact), Modifier.weight(1f)); AppSwitch(showContact, { showContact = it }) }
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                enabled = name.isNotBlank() && !busy && !uploading, modifier = Modifier.fillMaxWidth(),
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        runCatching {
                            AppState.api.updateMe(body(
                                "displayName" to name.trim(), "bio" to bio.trim().ifBlank { null }, "avatarUrl" to avatar, "coverUrl" to cover,
                                "country" to country.trim().ifBlank { null }, "city" to city.trim().ifBlank { null }, "gender" to gender,
                                "isPrivate" to isPrivate, "messagePrivacy" to msgPrivacy,
                                "languages" to languages.split(',', '،').map { it.trim() }.filter { it.isNotEmpty() },
                                "interests" to interests.split(',', '،').map { it.trim() }.filter { it.isNotEmpty() },
                                "contactEmail" to cEmail.trim().ifBlank { null }, "contactPhone" to cPhone.trim().ifBlank { null }, "showContact" to showContact,
                            ))
                        }.onSuccess { AppState.refreshMe(); nav.pop() }.onFailure { error = it.userMessage() }
                        busy = false
                    }
                },
            ) { Text(t(T.save)) }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TeacherProfileScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me = AppState.me.collectAsState().value ?: return
    val tp = me.teacherProfile
    var headline by remember { mutableStateOf(tp?.headline ?: "") }
    val specs = remember { mutableStateListOf<String>().apply { addAll(tp?.specializations ?: emptyList()) } }
    val modes = remember { mutableStateListOf<String>().apply { addAll(tp?.teachingModes ?: emptyList()) } }
    val ages = remember { mutableStateListOf<String>().apply { addAll(tp?.ageGroups ?: emptyList()) } }
    var langs by remember { mutableStateOf(tp?.teachingLanguages?.joinToString(", ") ?: "") }
    var free by remember { mutableStateOf(tp?.isFree ?: true) }
    var pMin by remember { mutableStateOf(tp?.priceMin?.toString() ?: "") }
    var pMax by remember { mutableStateOf(tp?.priceMax?.toString() ?: "") }
    var currency by remember { mutableStateOf(tp?.currency ?: "") }
    var years by remember { mutableStateOf(tp?.experienceYears?.toString() ?: "") }
    var quals by remember { mutableStateOf(tp?.qualifications ?: "") }
    var avail by remember { mutableStateOf(tp?.availability ?: "") }
    var error by remember { mutableStateOf<String?>(null) }
    val ageLabels = linkedMapOf("CHILDREN" to Str("أطفال", "Children"), "TEENS" to Str("يافعون", "Teens"), "ADULTS" to Str("كبار", "Adults"))
    @Composable fun toggles(map: Map<String, Str>, list: MutableList<String>) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { map.forEach { (k, v) -> FilterChip(k in list, { if (k in list) list.remove(k) else list.add(k) }, label = { Text(t(v)) }) } }
    }
    ScreenFrame(title = t(T4.teacherProfile)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(headline, { headline = it.take(160) }, label = { Text(t(T4.headline)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Labeled(t(T3.service)) { toggles(SPECIALIZATIONS, specs) }
            Labeled(t(T3.online)) { toggles(MODES, modes) }
            Labeled(t(T3.students)) { toggles(ageLabels, ages) }
            OutlinedTextField(langs, { langs = it.take(300) }, label = { Text(t(T4.languages)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Row(verticalAlignment = Alignment.CenterVertically) { Text(t(T3.free), Modifier.weight(1f)); AppSwitch(free, { free = it }) }
            if (!free) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(pMin, { pMin = it.filter(Char::isDigit).take(6) }, label = { Text(t(T4.priceFrom)) }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                OutlinedTextField(pMax, { pMax = it.filter(Char::isDigit).take(6) }, label = { Text(t(T4.priceTo)) }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                OutlinedTextField(currency, { currency = it.take(10) }, label = { Text(t(T4.currency)) }, singleLine = true, modifier = Modifier.weight(1f))
            }
            OutlinedTextField(years, { years = it.filter(Char::isDigit).take(2) }, label = { Text(t(T4.experienceYears)) }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
            OutlinedTextField(quals, { quals = it.take(3000) }, label = { Text(t(T4.qualifications)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 100.dp))
            OutlinedTextField(avail, { avail = it.take(2000) }, label = { Text(t(T4.availability)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 80.dp))
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(modifier = Modifier.fillMaxWidth(), onClick = {
                scope.launch {
                    runCatching {
                        AppState.api.saveTeacherProfile(body(
                            "headline" to headline.trim().ifBlank { null }, "specializations" to specs.toList(), "teachingModes" to modes.toList(), "ageGroups" to ages.toList(),
                            "teachingLanguages" to langs.split(',', '،').map { it.trim() }.filter { it.isNotEmpty() },
                            "isFree" to free, "priceMin" to if (free) null else pMin.toIntOrNull(), "priceMax" to if (free) null else pMax.toIntOrNull(),
                            "currency" to currency.trim().ifBlank { null }, "experienceYears" to years.toIntOrNull(),
                            "qualifications" to quals.trim().ifBlank { null }, "availability" to avail.trim().ifBlank { null },
                        ))
                    }.onSuccess { AppState.refreshMe(); nav.pop() }.onFailure { error = it.userMessage() }
                }
            }) { Text(if (me.isTeacher) t(T.save) else t(T4.becomeTeacher)) }
            if (me.isTeacher) TextButton(onClick = { scope.launch { runCatching { AppState.api.stopTeaching() }.onSuccess { AppState.refreshMe(); nav.pop() } } }) {
                Text(t(T4.stopTeaching), color = Tilawa.colors.danger)
            }
        }
    }
}

@Composable
fun NotificationPrefsScreen() {
    val scope = rememberCoroutineScope()
    val me = AppState.me.collectAsState().value ?: return
    var prefs by remember { mutableStateOf(me.notificationPrefs ?: NotificationPrefs()) }
    fun save(p: NotificationPrefs) {
        val old = prefs; prefs = p
        scope.launch { runCatching { AppState.api.updatePrefs(p) }.onSuccess { AppState.refreshMe() }.onFailure { prefs = old } }
    }
    ScreenFrame(title = t(T4.notifSettings)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp)) {
            listOf(
                T4.nPush to prefs.push, T4.nSocial to prefs.social, T4.nReviews to prefs.reviews, T4.nTeaching to prefs.teaching,
                T4.nMessages to prefs.messages, T4.nEmail to prefs.email, T4.nAnnouncements to prefs.announcements,
            ).forEachIndexed { i, (label, on) ->
                Row(Modifier.fillMaxWidth().padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(t(label), Modifier.weight(1f))
                    AppSwitch(on, { v ->
                        save(when (i) {
                            0 -> prefs.copy(push = v); 1 -> prefs.copy(social = v); 2 -> prefs.copy(reviews = v); 3 -> prefs.copy(teaching = v)
                            4 -> prefs.copy(messages = v); 5 -> prefs.copy(email = v); else -> prefs.copy(announcements = v)
                        })
                    })
                }
                HorizontalDivider(color = Tilawa.colors.border)
            }
        }
    }
}

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
fun SecurityScreen(openDelete: Boolean = false) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me = AppState.me.collectAsState().value ?: return
    var current by remember { mutableStateOf("") }
    var new by remember { mutableStateOf("") }
    var note by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var deleting by remember { mutableStateOf(openDelete) }
    val changed = t(T4.passwordChanged)
    ScreenFrame(title = t(T4.security)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            val ar = isAr()
            val cardShape = RoundedCornerShape(16.dp)
            val cardColors = androidx.compose.material3.CardDefaults.cardColors(containerColor = Tilawa.colors.surface)

            // ── Password card ──
            var googleProof by remember { mutableStateOf<String?>(null) }
            val pwCur = rememberPasswordVisibility(); val pwNew = rememberPasswordVisibility()
            androidx.compose.material3.Card(shape = cardShape, colors = cardColors) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("🔑", style = MaterialTheme.typography.titleMedium)
                        Text(if (me.hasPassword) t(T4.changePassword) else (if (ar) "إنشاء كلمة مرور" else "Set a password"), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                    }
                    if (!me.hasPassword) Text(
                        if (ar) "حسابك مسجّل بـGoogle بدون كلمة مرور. يمكنك إضافة كلمة مرور لتسجّل الدخول بالبريد أيضًا." else "Your account uses Google with no password. Add one to also sign in with your email.",
                        color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall,
                    )
                    if (me.hasPassword && googleProof == null) {
                        OutlinedTextField(current, { current = it }, label = { Text(t(T4.currentPassword)) }, singleLine = true, visualTransformation = pwCur.transformation, trailingIcon = pwCur.trailing, modifier = Modifier.fillMaxWidth())
                        FlowRow(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            if (me.googleLinked && GoogleAuth.available) TextButton(onClick = {
                                GoogleAuth.signIn { token, err -> if (token != null) { googleProof = token; error = null } else if (err != null) error = err }
                            }) { Text(if (ar) "تأكيد بحساب Google بدلًا منها" else "Confirm with Google instead", maxLines = 1, style = MaterialTheme.typography.bodySmall) }
                            TextButton(onClick = { nav.push(Screen.ForgotPassword) }) { Text(if (ar) "نسيت كلمة المرور؟" else "Forgot password?", maxLines = 1, style = MaterialTheme.typography.bodySmall) }
                        }
                    }
                    if (googleProof != null) Text("✓ " + (if (ar) "تم التأكيد بحساب Google" else "Confirmed with Google"), color = Tilawa.colors.brand)
                    OutlinedTextField(new, { new = it }, label = { Text(t(T4.newPassword)) }, supportingText = { Text(if (ar) "8 أحرف على الأقل" else "At least 8 characters") }, singleLine = true, visualTransformation = pwNew.transformation, trailingIcon = pwNew.trailing, modifier = Modifier.fillMaxWidth())
                    Button(enabled = new.length >= 8 && (!me.hasPassword || current.isNotEmpty() || googleProof != null), onClick = {
                        error = null; note = null
                        scope.launch {
                            runCatching { AppState.api.changePassword(current, new, googleProof) }
                                .onSuccess { token -> token?.let { AppState.replaceToken(it) }; note = changed; current = ""; new = ""; googleProof = null; AppState.refreshMe() }
                                .onFailure { error = it.userMessage() }
                        }
                    }, modifier = Modifier.fillMaxWidth()) { Text(if (me.hasPassword) t(T4.changePassword) else (if (ar) "حفظ كلمة المرور" else "Save password")) }
                }
            }

            // ── Google account card ──
            androidx.compose.material3.Card(shape = cardShape, colors = cardColors) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("G", fontWeight = FontWeight.Bold, color = Tilawa.colors.brand, style = MaterialTheme.typography.titleMedium)
                        Text(t(T4.googleAccount), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                    }
                    if (me.googleLinked) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("✓", color = Tilawa.colors.brand, fontWeight = FontWeight.Bold)
                            Text(t(T4.linked), color = Tilawa.colors.brand)
                        }
                        OutlinedButton(enabled = me.hasPassword, onClick = { scope.launch { runCatching { AppState.api.unlinkGoogle() }.onSuccess { AppState.refreshMe() }.onFailure { error = it.userMessage() } } }, modifier = Modifier.fillMaxWidth()) { Text(t(T4.unlinkGoogle)) }
                        if (!me.hasPassword) Text(if (isAr()) "أنشئ كلمة مرور أولًا قبل إلغاء الربط حتى لا تفقد الدخول لحسابك." else "Set a password first, so you can still sign in after unlinking.", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                    } else if (GoogleAuth.available) {
                        OutlinedButton(onClick = {
                            GoogleAuth.signIn { token, err ->
                                if (token == null) { error = err; return@signIn }
                                scope.launch { runCatching { AppState.api.linkGoogle(token) }.onSuccess { AppState.refreshMe() }.onFailure { error = it.userMessage() } }
                            }
                        }, modifier = Modifier.fillMaxWidth()) { Text(t(T4.linkGoogle)) }
                    }
                }
            }

            // ── Feedback (success / error) ──
            note?.let { Text(it, color = Tilawa.colors.brand, modifier = Modifier.padding(horizontal = 4.dp)) }
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 4.dp)) }

            // ── Danger zone card ──
            androidx.compose.material3.Card(
                shape = cardShape,
                colors = androidx.compose.material3.CardDefaults.cardColors(containerColor = Tilawa.colors.danger.copy(alpha = 0.06f)),
                border = androidx.compose.foundation.BorderStroke(1.dp, Tilawa.colors.danger.copy(alpha = 0.25f)),
            ) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("⚠", color = Tilawa.colors.danger, style = MaterialTheme.typography.titleMedium)
                        Text(t(T4.deleteAccount), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, color = Tilawa.colors.danger)
                    }
                    Text(t(T4.deleteWarning), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                    Button(
                        onClick = { deleting = true }, modifier = Modifier.fillMaxWidth(),
                        colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = Tilawa.colors.danger),
                    ) { Text(t(T4.deleteAccount), color = Color.White, fontWeight = FontWeight.SemiBold) }
                }
            }
        }
    }
    if (deleting) {
        var confirm by remember { mutableStateOf("") }
        var err by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { deleting = false },
            title = { Text(t(T4.deleteAccount)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(t(T4.deleteWarning))
                    val pwDel = rememberPasswordVisibility()
                    OutlinedTextField(
                        confirm, { confirm = it }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                        label = { Text(if (me.hasPassword) t(T.password) else t(T4.typeUsername)) },
                        visualTransformation = if (me.hasPassword) pwDel.transformation else androidx.compose.ui.text.input.VisualTransformation.None,
                        trailingIcon = if (me.hasPassword) pwDel.trailing else null,
                    )
                    // Google-linked: confirm with Google instead of a password you may not remember.
                    if (me.googleLinked && GoogleAuth.available) TextButton(onClick = {
                        GoogleAuth.signIn { token, e ->
                            if (token == null) { if (e != null) err = e; return@signIn }
                            scope.launch {
                                runCatching { AppState.api.deleteAccount(null, null, token) }
                                    .onSuccess { deleting = false; AppState.signOut(); nav.resetToMain() }.onFailure { err = it.userMessage() }
                            }
                        }
                    }) { Text(if (isAr()) "أو التأكيد بحساب Google" else "Or confirm with Google", color = Tilawa.colors.danger) }
                    err?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                TextButton(enabled = confirm.isNotBlank(), onClick = {
                    scope.launch {
                        runCatching { AppState.api.deleteAccount(if (me.hasPassword) confirm else null, if (me.hasPassword) null else confirm) }
                            .onSuccess { deleting = false; AppState.signOut(); nav.resetToMain() }.onFailure { err = it.userMessage() }
                    }
                }) { Text(t(T3.delete), color = Tilawa.colors.danger) }
            },
            dismissButton = { TextButton(onClick = { deleting = false }) { Text(t(T.cancel)) } },
        )
    }
}

@Composable
fun VerificationScreen() {
    val scope = rememberCoroutineScope()
    val st = rememberLoad(Unit) { AppState.api.verificationRequests() }
    var kind by remember { mutableStateOf("INDIVIDUAL") }
    var details by remember { mutableStateOf("") }
    var links by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    ScreenFrame(title = t(T4.verification)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            st.data?.forEach { r ->
                Card { Column(Modifier.padding(14.dp)) {
                    Row { Text(r.kind, Modifier.weight(1f), fontWeight = FontWeight.SemiBold); Pill(r.status) }
                    r.decisionNote?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                } }
            }
            val pending = st.data?.any { it.status == "PENDING" } == true
            if (!pending) {
                Labeled(t(T4.verifyAs)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("INDIVIDUAL" to T4.individual, "TEACHER" to T.teacher, "INSTITUTION" to T.institution).forEach { (k, v) -> FilterChip(kind == k, { kind = k }, label = { Text(t(v)) }) }
                    }
                }
                OutlinedTextField(details, { details = it.take(3000) }, label = { Text(t(T4.verifyDetails)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 120.dp))
                OutlinedTextField(links, { links = it.take(1000) }, label = { Text(t(T4.links)) }, modifier = Modifier.fillMaxWidth())
                error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                Button(enabled = details.trim().length >= 20, modifier = Modifier.fillMaxWidth(), onClick = {
                    scope.launch { runCatching { AppState.api.requestVerification(kind, details.trim(), links) }.onSuccess { details = ""; st.reload() }.onFailure { error = it.userMessage() } }
                }) { Text(t(T4.submit)) }
            } else Text(t(T4.requestSent), color = Tilawa.colors.muted)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ContactScreen() {
    val scope = rememberCoroutineScope()
    val me = AppState.me.collectAsState().value
    var name by remember { mutableStateOf(me?.displayName ?: "") }
    var email by remember { mutableStateOf(me?.email ?: "") }
    var subject by remember { mutableStateOf("GENERAL") }
    var message by remember { mutableStateOf("") }
    var done by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    ScreenFrame(title = t(T4.contactUs)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (done) Text(t(T4.sent), color = Tilawa.colors.brand, style = MaterialTheme.typography.titleMedium) else {
            OutlinedTextField(name, { name = it.take(120) }, label = { Text(t(T4.name)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(email, { email = it.trim().take(200) }, label = { Text(t(T.email)) }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
            // A drop-down list, like the website's select.
            var subjectMenu by remember { mutableStateOf(false) }
            Box(Modifier.fillMaxWidth()) {
                OutlinedTextField(
                    t(SUBJECTS.getValue(subject)), {}, readOnly = true, singleLine = true, label = { Text(t(T4.subject)) },
                    trailingIcon = { Icon(Icons.Filled.ArrowDropDown, null) }, modifier = Modifier.fillMaxWidth(),
                )
                Box(Modifier.matchParentSize().padding(top = 8.dp).clickable { subjectMenu = true })
                DropdownMenu(subjectMenu, { subjectMenu = false }) {
                    SUBJECTS.forEach { (k, v) ->
                        DropdownMenuItem(
                            text = { Text(t(v), color = if (k == subject) Tilawa.colors.brand else Tilawa.colors.text, fontWeight = if (k == subject) FontWeight.SemiBold else null) },
                            onClick = { subject = k; subjectMenu = false },
                        )
                    }
                }
            }
            OutlinedTextField(message, { message = it.take(5000) }, label = { Text(t(T4.message)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 140.dp))
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(enabled = name.isNotBlank() && email.contains("@") && message.trim().length >= 10, modifier = Modifier.fillMaxWidth(), onClick = {
                scope.launch { runCatching { AppState.api.contact(name.trim(), email, subject, message.trim()) }.onSuccess { done = true }.onFailure { error = it.userMessage() } }
            }) { Text(t(T3.send)) }
            }
        }
    }
}

@Composable
fun ForgotPasswordScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    var email by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var pass by remember { mutableStateOf("") }
    var step by remember { mutableStateOf(0) }
    var note by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var noAccount by remember { mutableStateOf(false) }
    val sentText = t(T4.codeSentTo)
    val ar = isAr()
    fun send() {
        error = null; noAccount = false
        scope.launch {
            runCatching { AppState.api.forgotPassword(email) }.onSuccess {
                step = 1
                note = (if (it.alreadySent) (if (ar) "أرسلنا رمزًا منذ قليل وما زال صالحًا. تحقق من بريدك (والرسائل غير المرغوبة)." else "We sent a code a moment ago and it is still valid. Check your inbox (and spam).") else sentText) +
                    (it.devCode?.let { c -> " ($c)" } ?: "") +
                    (if (it.googleOnly) (if (ar) "\nحسابك مُسجَّل بـ Google وليس له كلمة مرور بعد — يمكنك إنشاء واحدة بهذا الرمز." else "\nYour account uses Google and has no password yet — you can create one with this code.") else "")
            }.onFailure { e ->
                error = e.userMessage()
                noAccount = (e as? com.tilawaspace.app.data.ApiException)?.code == "NO_ACCOUNT"
            }
        }
    }
    AuthLayout(t(T4.forgotTitle)) {
        Field(email, { email = it.trim() }, t(T.email), keyboard = KeyboardType.Email)
        if (step == 1) {
            Field(code, { code = it.filter(Char::isDigit).take(6) }, t(T.code), keyboard = KeyboardType.Number)
            Field(pass, { pass = it }, t(T4.newPassword), password = true)
        }
        note?.let { Text(it, color = Tilawa.colors.brand, style = MaterialTheme.typography.bodySmall) }
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
        if (noAccount) OutlinedButton(onClick = { nav.replace(Screen.Register) }, modifier = Modifier.fillMaxWidth()) { Text(if (ar) "إنشاء حساب جديد" else "Create a new account") }
        if (step == 0) Button(enabled = email.contains("@"), modifier = Modifier.fillMaxWidth(), onClick = { send() }) { Text(t(T4.sendCode)) }
        else Button(enabled = code.length == 6 && pass.length >= 8, modifier = Modifier.fillMaxWidth(), onClick = {
            error = null
            scope.launch { runCatching { AppState.api.resetPassword(email, code, pass) }.onSuccess { nav.replace(Screen.Login) }.onFailure { error = it.userMessage() } }
        }) { Text(t(T4.changePassword)) }
    }
}


/** Institution details (address, website, programs, registration, social links) — as on the website's settings. */
@Composable
fun InstitutionProfileScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me = AppState.me.collectAsState().value ?: return
    val ip = me.institutionProfile
    var address by remember { mutableStateOf(ip?.address ?: "") }
    var website by remember { mutableStateOf(ip?.website ?: "") }
    var programs by remember { mutableStateOf(ip?.programs ?: "") }
    var registration by remember { mutableStateOf(ip?.registrationInfo ?: "") }
    var social by remember { mutableStateOf(ip?.socialLinks?.entries?.joinToString("\n") { "${it.key}=${it.value}" } ?: "") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    ScreenFrame(title = t(Str("بيانات المؤسسة", "Institution details"))) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(address, { address = it.take(300) }, label = { Text(t(Str("العنوان", "Address"))) }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(website, { website = it.trim().take(300) }, label = { Text(t(Str("الموقع الإلكتروني", "Website"))) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(programs, { programs = it.take(4000) }, label = { Text(t(Str("البرامج والحلقات", "Programs"))) }, modifier = Modifier.fillMaxWidth().heightIn(min = 110.dp))
            OutlinedTextField(registration, { registration = it.take(2000) }, label = { Text(t(Str("طريقة التسجيل", "How to register"))) }, modifier = Modifier.fillMaxWidth().heightIn(min = 90.dp))
            OutlinedTextField(
                social, { social = it.take(2000) }, label = { Text(t(Str("روابط التواصل (سطر لكل رابط: الاسم=الرابط)", "Social links (one per line: name=url)"))) },
                placeholder = { Text("facebook=https://facebook.com/…") }, modifier = Modifier.fillMaxWidth().heightIn(min = 90.dp),
            )
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                enabled = !busy, modifier = Modifier.fillMaxWidth(),
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        runCatching {
                            val links = social.lines().mapNotNull { l -> l.split('=', limit = 2).takeIf { it.size == 2 && it[0].isNotBlank() }?.let { it[0].trim() to it[1].trim() } }.toMap()
                            AppState.api.saveInstitution(body(
                                "address" to address.trim().ifBlank { null }, "website" to website.ifBlank { null },
                                "programs" to programs.trim().ifBlank { null }, "registrationInfo" to registration.trim().ifBlank { null }, "socialLinks" to links,
                            ))
                        }.onSuccess { AppState.refreshMe(); nav.pop() }.onFailure { error = it.userMessage() }
                        busy = false
                    }
                },
            ) { Text(t(T.save)) }
        }
    }
}
