import 'package:flutter/material.dart';
import '../models/opportunity.dart';
import 'widgets/opportunity_card.dart';
import '../data/mock_opportunities.dart';
import 'widgets/home_header.dart';
import 'widgets/section_title.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {

    

    return Scaffold(
      appBar: AppBar(
        title: const Text("Yarpoe"),
      ),
      body: ListView(
        children: [

          const HomeHeader(),

          const SectionTitle(
            title: "🔥 New Opportunities",
          ),

          ...mockOpportunities.map(
            (opportunity) => OpportunityCard(
              opportunity: opportunity,
            ),
        ),

        ],
      ),
    );
  }
}