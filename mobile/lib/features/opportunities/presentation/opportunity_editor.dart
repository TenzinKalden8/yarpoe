import 'package:flutter/material.dart';
import '../models/opportunity.dart';

class OpportunityEditor extends StatefulWidget {
  const OpportunityEditor({
    super.key,
    this.initial,
    required this.id,
    required this.uid,
    required this.name,
    required this.save,
  });
  final Opportunity? initial;
  final String id, uid, name;
  final Future<void> Function(Opportunity) save;
  @override
  State<OpportunityEditor> createState() => _EditorState();
}

class _EditorState extends State<OpportunityEditor> {
  final form = GlobalKey<FormState>();
  late String title = widget.initial?.title ?? '';
  late String description = widget.initial?.description ?? '';
  late String type = widget.initial?.type ?? opportunityTypes.first;
  late String link = widget.initial?.applicationUrl ?? '';
  late String deadline = widget.initial == null
      ? ''
      : dateLabel(widget.initial!.deadline);
  bool busy = false;
  String? error;

  Future<void> submit() async {
    if (busy || !form.currentState!.validate()) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await widget.save(
        Opportunity(
          id: widget.id,
          ownerUid: widget.uid,
          organisationName: widget.name,
          title: title.trim(),
          description: description.trim(),
          type: type,
          deadline: parseDeadline(deadline.trim())!,
          applicationUrl: link.trim().isEmpty ? null : link.trim(),
          published: widget.initial?.published ?? false,
        ),
      );
      if (mounted) Navigator.of(context).pop();
    } catch (_) {
      if (mounted) {
        setState(() {
          busy = false;
          error = 'Could not save. Check your connection and approval.';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(
        widget.initial == null ? 'Create opportunity' : 'Edit opportunity',
      ),
    ),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(widget.name, style: Theme.of(context).textTheme.titleMedium),
          TextFormField(
            initialValue: title,
            enabled: !busy,
            maxLength: 120,
            decoration: const InputDecoration(labelText: 'Title'),
            onChanged: (v) => title = v,
            validator: (v) =>
                (v ?? '').trim().isEmpty ? 'Enter a title.' : null,
          ),
          TextFormField(
            initialValue: description,
            enabled: !busy,
            maxLines: 4,
            maxLength: 4000,
            decoration: const InputDecoration(labelText: 'Description'),
            onChanged: (v) => description = v,
            validator: (v) =>
                (v ?? '').trim().isEmpty ? 'Enter a description.' : null,
          ),
          DropdownButtonFormField<String>(
            initialValue: type,
            decoration: const InputDecoration(labelText: 'Opportunity type'),
            items: opportunityTypes
                .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                .toList(),
            onChanged: busy ? null : (v) => setState(() => type = v!),
          ),
          TextFormField(
            initialValue: deadline,
            enabled: !busy,
            decoration: const InputDecoration(
              labelText: 'Application deadline',
              hintText: 'YYYY-MM-DD',
            ),
            onChanged: (v) => deadline = v,
            validator: (v) => parseDeadline((v ?? '').trim()) == null
                ? 'Enter a valid date as YYYY-MM-DD.'
                : null,
          ),
          TextFormField(
            initialValue: link,
            enabled: !busy,
            keyboardType: TextInputType.url,
            maxLength: 2048,
            decoration: const InputDecoration(
              labelText: 'Application link (optional)',
            ),
            onChanged: (v) => link = v,
            validator: (v) =>
                (v ?? '').trim().isNotEmpty && applicationUri(v!.trim()) == null
                ? 'Enter an HTTPS link with a domain name.'
                : null,
          ),
          if (error != null) Text(error!),
          FilledButton(
            onPressed: busy ? null : submit,
            child: Text(
              busy
                  ? 'Saving…'
                  : widget.initial == null
                  ? 'Save draft'
                  : 'Save changes',
            ),
          ),
        ],
      ),
    ),
  );
}
