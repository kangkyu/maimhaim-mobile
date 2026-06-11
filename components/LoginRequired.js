import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

// Shown by auth-gated screens (Notes, Bookmarks) when logged out. Sends the user to the
// Account tab to log in.
export default function LoginRequired({ navigation, title }) {
  return (
    <View style={styles.wrap}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <Text style={styles.msg}>로그인이 필요합니다.</Text>
      <Pressable style={styles.btn} onPress={() => navigation.navigate('Account')}>
        <Text style={styles.btnText}>로그인하러 가기</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', color: colors.textStrong },
  msg: { color: colors.textSub },
  btn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12 },
  btnText: { color: '#fff', fontWeight: '600' },
});
