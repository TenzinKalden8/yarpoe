import 'package:flutter/material.dart';
import '../data/opportunity_repository.dart';
import '../models/opportunity.dart';
import '../../../shared/widgets/app_search_bar.dart';
import 'opportunity_detail_screen.dart';
import 'opportunity_editor.dart';

class OpportunityWorkspace extends StatefulWidget {
  const OpportunityWorkspace({
    super.key,
    required this.repository,
    required this.uid,
    this.organisation,
  });
  final OpportunityRepository repository;
  final String uid;
  final String? organisation;
  @override
  State<OpportunityWorkspace> createState() => _WorkspaceState();
}

class _WorkspaceState extends State<OpportunityWorkspace> {
  final navigator = GlobalKey<NavigatorState>();
  late final listings = widget.repository.watchListings(
    ownerUid: widget.organisation == null ? null : widget.uid,
  );

  void edit([Opportunity? item]) {
    final id = item?.id ?? widget.repository.listings.doc().id;
    navigator.currentState!.push(
      MaterialPageRoute<void>(
        builder: (_) => OpportunityEditor(
          initial: item,
          id: id,
          uid: widget.uid,
          name: widget.organisation!,
          save: (updated) =>
              widget.repository.save(updated, creating: item == null),
        ),
      ),
    );
  }

  void showDetails(Opportunity item) {
    final live = widget.repository.watchPublished(item.id);
    navigator.currentState!.push(
      MaterialPageRoute<void>(
        builder: (_) => OpportunityDetailScreen(opportunity: live),
      ),
    );
  }

  Future<void> toggle(Opportunity item) async {
    try {
      await widget.repository.publish(
        item.id,
        !item.published,
        widget.organisation!,
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Could not change publication status. Check your approval and connection.',
            ),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) => NavigatorPopHandler<void>(
    onPopWithResult: (_) => navigator.currentState!.pop(),
    child: Navigator(
      key: navigator,
      onGenerateRoute: (_) => MaterialPageRoute<void>(
        builder: (context) => StreamBuilder<List<Opportunity>>(
          stream: listings,
          builder: (context, snapshot) {
            if (snapshot.hasError) {
              return const Center(
                child: Text('Listings unavailable. Check your connection.'),
              );
            }
            if (!snapshot.hasData) {
              return const Center(child: CircularProgressIndicator());
            }
            final items = snapshot.data!;
            if (widget.organisation == null) {
              return DiscoveryList(items: items, onOpen: showDetails);
            }
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  widget.organisation!,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Text(
                  'My opportunities',
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                const SizedBox(height: 12),
                FilledButton.icon(
                  onPressed: () => edit(),
                  icon: const Icon(Icons.add),
                  label: const Text('Create opportunity'),
                ),
                if (items.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('You have no opportunities yet.'),
                  ),
                for (final item in items)
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.title,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          Text(
                            '${item.published ? "Published" : "Draft"} · ${item.type} · ${deadlineStatus(item.deadline)}',
                          ),
                          Wrap(
                            children: [
                              TextButton(
                                onPressed: () => edit(item),
                                child: const Text('Edit'),
                              ),
                              TextButton(
                                onPressed: () => toggle(item),
                                child: Text(
                                  item.published ? 'Unpublish' : 'Publish',
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    ),
  );
}

class DiscoveryList extends StatefulWidget {
  const DiscoveryList({super.key, required this.items, required this.onOpen});
  final List<Opportunity> items;
  final ValueChanged<Opportunity> onOpen;
  @override
  State<DiscoveryList> createState() => _DiscoveryState();
}

class _DiscoveryState extends State<DiscoveryList> {
  String search = '';
  String type = 'All types';
  @override
  Widget build(BuildContext context) {
    final matches = widget.items
        .where(
          (item) =>
              item.published &&
              (type == 'All types' || type == item.type) &&
              (item.title.toLowerCase().contains(search) ||
                  item.organisationName.toLowerCase().contains(search)),
        )
        .toList();
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Discover opportunities',
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 12),
              AppSearchBar(
                hintText: 'Search title or organisation',
                onChanged: (v) =>
                    setState(() => search = v.trim().toLowerCase()),
              ),
              DropdownButton<String>(
                value: type,
                isExpanded: true,
                items: ['All types', ...opportunityTypes]
                    .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                    .toList(),
                onChanged: (v) => setState(() => type = v!),
              ),
            ],
          ),
        ),
        Expanded(
          child: matches.isEmpty
              ? const Center(child: Text('No matching opportunities.'))
              : ListView.builder(
                  itemCount: matches.length,
                  itemBuilder: (context, index) {
                    final item = matches[index];
                    return ListTile(
                      title: Text(item.title),
                      subtitle: Text(
                        '${item.organisationName} · ${item.type}\n${deadlineStatus(item.deadline)}',
                      ),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => widget.onOpen(item),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
