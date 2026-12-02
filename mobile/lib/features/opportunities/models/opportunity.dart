class Opportunity {
  final String id;
  final String title;

  final String organizationId;
  final String organizationName;
  final String organizationLogoUrl;

  final String description;

  final String location;
  final String workMode;

  final List<String> categories;

  final String stipend;
  final String duration;

  final DateTime applicationDeadline;
  final DateTime postedAt;

  final String applicationUrl;

  final bool isPublished;
  final bool isFeatured;


  const Opportunity({
    required this.id,
    required this.title,
    required this.organizationId,
    required this.organizationName,
    required this.organizationLogoUrl,
    required this.description,
    required this.location,
    required this.workMode,
     required this.categories,
    required this.stipend,
    required this.duration,
    required this.applicationDeadline,
    required this.postedAt,
    required this.applicationUrl,
    required this.isPublished,
    required this.isFeatured,
  });

  factory Opportunity.fromMap(Map<String, dynamic> map) {
    return Opportunity(
      id: map['id'],
      title: map['title'],
      organizationId: map['organizationId'],
      organizationName: map['organizationName'],
      organizationLogoUrl: map['organizationLogoUrl'],
      description: map['description'],
      location: map['location'],
      workMode: map['workMode'],
      categories: List<String>.from(map['categories']),
      stipend: map['stipend'],
      duration: map['duration'],
      applicationDeadline: DateTime.parse(map['applicationDeadline']),
      postedAt: DateTime.parse(map['postedAt']),
      applicationUrl: map['applicationUrl'],
      isPublished: map['isPublished'],
      isFeatured: map['isFeatured'],
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'title': title,
      'organizationId': organizationId,
      'organizationName': organizationName,
      'organizationLogoUrl': organizationLogoUrl,
      'description': description,
      'location': location,
      'workMode': workMode,
      'categories': categories,
      'stipend': stipend,
      'duration': duration,
      'applicationDeadline': applicationDeadline.toIso8601String(),
      'postedAt': postedAt.toIso8601String(),
      'applicationUrl': applicationUrl,
      'isPublished': isPublished,
      'isFeatured': isFeatured,
    };
  }
}
