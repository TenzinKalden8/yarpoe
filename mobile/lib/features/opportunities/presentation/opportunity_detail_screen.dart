import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/opportunity.dart';

class OpportunityDetailScreen extends StatelessWidget {
  const OpportunityDetailScreen({super.key, required this.opportunity});
  final Stream<Opportunity?> opportunity;

  Future<void> openLink(BuildContext context, String value) async {
    final uri = applicationUri(value);
    if (uri == null) return;
    try {
      if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return;
    } catch (_) {
      // The system may have no browser available.
    }
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open the application link.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Opportunity details')),
    body: StreamBuilder<Opportunity?>(
      stream: opportunity,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        final item = snapshot.data;
        if (snapshot.hasError || item == null || !item.published) {
          return const Center(child: Text('This opportunity is unavailable.'));
        }
        final link = item.applicationUrl;
        return ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(item.title, style: Theme.of(context).textTheme.headlineSmall),
            Text(item.organisationName),
            const SizedBox(height: 12),
            Text(item.type),
            Text('Apply by ${dateLabel(item.deadline)}'),
            const SizedBox(height: 20),
            Text(item.description),
            if (link != null && applicationUri(link) != null) ...[
              const SizedBox(height: 20),
              FilledButton(
                onPressed: () => openLink(context, link),
                child: const Text('Open application link'),
              ),
            ],
          ],
        );
      },
    ),
  );
}
