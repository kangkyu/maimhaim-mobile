import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { apiPost } from '../lib/api';
import { useAuth } from '../lib/auth';
import { colors } from '../lib/theme';

// Account tab: logged-out → login (user + admin) / signup tabs; logged-in → profile + logout.
// RN port of web's LoginForm + SignupForm + AuthModal.
export default function AccountScreen() {
  const { me, logout } = useAuth();
  const [tab, setTab] = useState('login');

  if (me) {
    return (
      <View style={styles.profile}>
        <Text style={styles.profileName}>{me.nickname || me.first_name || me.email}</Text>
        <Text style={styles.profileTier}>({me.tier})</Text>
        <Pressable style={styles.logoutBtn} onPress={logout}><Text style={styles.logoutText}>로그아웃 / Log out</Text></Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.tabs}>
        <Pressable style={[styles.tab, tab === 'login' && styles.tabActive]} onPress={() => setTab('login')}>
          <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>로그인</Text>
        </Pressable>
        <Pressable style={[styles.tab, tab === 'signup' && styles.tabActive]} onPress={() => setTab('signup')}>
          <Text style={[styles.tabText, tab === 'signup' && styles.tabTextActive]}>회원가입</Text>
        </Pressable>
      </View>
      {tab === 'login' ? <LoginForm onSwitchToSignup={() => setTab('signup')} /> : <SignupForm onSwitchToLogin={() => setTab('login')} />}
    </ScrollView>
  );
}

function LoginForm({ onSwitchToSignup }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminId, setAdminId] = useState('');
  const [adminPw, setAdminPw] = useState('');
  const [showAdmin, setShowAdmin] = useState(false);
  const [err, setErr] = useState(null);
  const [adminErr, setAdminErr] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submitRegular() {
    setBusy(true); setErr(null);
    const r = await login('/maimhaim-login', { email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (!r.ok) setErr(r.error);
  }
  async function submitAdmin() {
    setBusy(true); setAdminErr(null);
    const r = await login('/dev-login', { id: adminId.trim(), password: adminPw });
    setBusy(false);
    if (!r.ok) setAdminErr(r.error);
  }

  return (
    <View>
      <TextInput style={styles.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address"
                 value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="비밀번호" secureTextEntry value={password} onChangeText={setPassword} />
      <Pressable style={styles.primaryBtn} disabled={busy} onPress={submitRegular}><Text style={styles.primaryBtnText}>{busy ? '…' : '로그인'}</Text></Pressable>
      {err && <Text style={styles.error}>{err}</Text>}

      <Text style={styles.switchRow}>
        계정이 없으신가요? <Text style={styles.link} onPress={onSwitchToSignup}>회원가입</Text>
      </Text>

      <Pressable style={styles.adminToggle} onPress={() => setShowAdmin((v) => !v)}>
        <Text style={styles.adminToggleText}>🛡 관리자 로그인</Text>
      </Pressable>
      {showAdmin && (
        <View style={styles.adminBox}>
          <Text style={styles.adminTitle}>관리자 로그인</Text>
          <TextInput style={styles.input} placeholder="관리자 ID" autoCapitalize="none" value={adminId} onChangeText={setAdminId} />
          <TextInput style={styles.input} placeholder="비밀번호" secureTextEntry value={adminPw} onChangeText={setAdminPw} />
          <Pressable style={styles.adminBtn} disabled={busy} onPress={submitAdmin}><Text style={styles.primaryBtnText}>관리자 로그인</Text></Pressable>
          {adminErr && <Text style={styles.error}>{adminErr}</Text>}
        </View>
      )}
    </View>
  );
}

function SignupForm({ onSwitchToLogin }) {
  const { refresh } = useAuth();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [code, setCode] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const payload = () => ({
    name: name.trim(), nickname: nickname.trim() || name.trim(),
    email: email.trim().toLowerCase(), password,
    agreed_terms: agreedTerms, agreed_privacy: agreedPrivacy,
  });

  async function sendCode() {
    setBusy(true); setErr(null);
    const r = await apiPost('/maimhaim-signup/send-code', payload());
    setBusy(false);
    if (r.ok && r.data?.success) setStep(2);
    else setErr(r.data?.error || `발송 실패 (${r.status})`);
  }
  async function verify() {
    setBusy(true); setErr(null);
    const r = await apiPost('/maimhaim-signup/verify-code', { ...payload(), verification_code: code.trim() });
    setBusy(false);
    if (r.ok && r.data?.success) { setStep(3); refresh(); }
    else setErr(r.data?.error || `인증 실패 (${r.status})`);
  }

  if (step === 3) {
    return (
      <View>
        <Text style={styles.successTitle}>회원가입 완료</Text>
        <Text style={styles.success}>가입이 완료되었습니다. <Text style={styles.link} onPress={onSwitchToLogin}>로그인</Text>해 주세요.</Text>
      </View>
    );
  }

  return (
    <View>
      {step === 1 && (
        <>
          <TextInput style={styles.input} placeholder="이름 (2자 이상)" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="닉네임 (선택)" value={nickname} onChangeText={setNickname} />
          <TextInput style={styles.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <TextInput style={styles.input} placeholder="비밀번호" secureTextEntry value={password} onChangeText={setPassword} />
          <View style={styles.checkRow}><Switch value={agreedTerms} onValueChange={setAgreedTerms} /><Text style={styles.checkLabel}>이용약관 동의</Text></View>
          <View style={styles.checkRow}><Switch value={agreedPrivacy} onValueChange={setAgreedPrivacy} /><Text style={styles.checkLabel}>개인정보 처리방침 동의</Text></View>
          <Pressable style={styles.primaryBtn} disabled={busy} onPress={sendCode}><Text style={styles.primaryBtnText}>{busy ? '…' : '인증번호 받기'}</Text></Pressable>
        </>
      )}
      {step === 2 && (
        <>
          <Text style={styles.sub}>{email} 로 인증번호를 보냈습니다. 6자리를 입력하세요.</Text>
          <TextInput style={styles.input} placeholder="000000" keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} />
          <Pressable style={styles.primaryBtn} disabled={busy} onPress={verify}><Text style={styles.primaryBtnText}>{busy ? '…' : '가입 완료'}</Text></Pressable>
        </>
      )}
      {err && <Text style={styles.error}>{err}</Text>}
      <Text style={styles.switchRow}>이미 계정이 있으신가요? <Text style={styles.link} onPress={onSwitchToLogin}>로그인</Text></Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20 },
  profile: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  profileName: { fontSize: 20, fontWeight: '700', color: colors.textStrong },
  profileTier: { color: colors.textMuted },
  logoutBtn: { marginTop: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12 },
  logoutText: { color: colors.text },
  tabs: { flexDirection: 'row', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { color: colors.textMuted, fontWeight: '600' },
  tabTextActive: { color: colors.primary },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 10, fontSize: 15, marginBottom: 10 },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '600' },
  error: { color: colors.danger, marginTop: 8 },
  switchRow: { marginTop: 16, color: colors.textSub },
  link: { color: colors.primary, fontWeight: '600' },
  adminToggle: { marginTop: 24, alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.borderLight, paddingTop: 16 },
  adminToggleText: { color: colors.adminAccent, fontSize: 13 },
  adminBox: { marginTop: 12, backgroundColor: colors.adminBg, borderWidth: 1, borderColor: colors.adminBorder, borderRadius: 8, padding: 14, gap: 2 },
  adminTitle: { color: colors.adminAccent, fontWeight: '600', marginBottom: 8 },
  adminBtn: { backgroundColor: colors.adminAccent, borderRadius: 6, paddingVertical: 11, alignItems: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  checkLabel: { color: colors.text },
  sub: { color: colors.textSub, marginBottom: 10 },
  successTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  success: { color: colors.text },
});
