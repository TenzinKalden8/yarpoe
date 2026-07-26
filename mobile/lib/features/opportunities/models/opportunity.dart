class Opportunity {
  final String id;
  final String title;
  final String organizationId;
  final String organizationName;
  final String description;

  final String location;
  final String workMode;

  final String category;

  final String stipend;

  final String duration;

  final DateTime applicationDeadline;

  final DateTime postedAt;

  final String applicationUrl;

  final bool isPublished;

  const Opportunity({
    required this.id,
    required this.title,
    required this.organizationId,
    required this.organizationName,
    required this.description,
    required this.location,
    required this.workMode,
    required this.category,
    required this.stipend,
    required this.duration,
    required this.applicationDeadline,
    required this.postedAt,
    required this.applicationUrl,
    required this.isPublished,
  });

  factory Opportunity.fromMap(Map<String, dynamic> map) {
    return Opportunity(
      id: map['id'],
      title: map['title'],
      organizationId: map['organizationId'],
      organizationName: map['organizationName'],
      description: map['description'],
      location: map['location'],
      workMode: map['workMode'],
      category: map['category'],
      stipend: map['stipend'],
      duration: map['duration'],
      applicationDeadline: DateTime.parse(map['applicationDeadline']),
      postedAt: DateTime.parse(map['postedAt']),
      applicationUrl: map['applicationUrl'],
      isPublished: map['isPublished'],
    );
}

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'title': title,
      'organizationId': organizationId,
      'organizationName': organizationName,
      'description': description,
      'location': location,
      'workMode': workMode,
      'category': category,
      'stipend': stipend,
      'duration': duration,
      'applicationDeadline': applicationDeadline.toIso8601String(),
      'postedAt': postedAt.toIso8601String(),
      'applicationUrl': applicationUrl,
      'isPublished': isPublished,
    };
  }


  
}