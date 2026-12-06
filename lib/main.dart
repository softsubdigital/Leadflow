import 'package:flutter/material.dart';
import 'api.dart';
import 'screens/auth_screen.dart';
import 'screens/home_screen.dart';
import 'splash_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Api.I.init();
  runApp(const SoftsubApp());
}

class SoftsubApp extends StatelessWidget {
  const SoftsubApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Softsub',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(useMaterial3: true, colorSchemeSeed: const Color(0xFF163ABF)),
        home: const _Root(),
      );
}

/// Shows the splash for about two seconds, then the login or home screen.
class _Root extends StatefulWidget {
  const _Root();
  @override
  State<_Root> createState() => _RootState();
}

class _RootState extends State<_Root> {
  bool _showSplash = true;

  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 2000), () {
      if (mounted) setState(() => _showSplash = false);
    });
  }

  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
        duration: const Duration(milliseconds: 400),
        child: _showSplash
            ? const SplashScreen(key: ValueKey('splash'))
            : ValueListenableBuilder<String?>(
                key: const ValueKey('app'),
                valueListenable: Api.I.token,
                builder: (_, t, __) => t == null ? const AuthScreen() : const HomeScreen(),
              ),
      );
}
