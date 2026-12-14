import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";

/** Prompt arguments are strings on the wire; list arguments are comma-separated. */
function list(value: string | undefined): string[] {
  return (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
}

function userMessage(text: string) {
  return { messages: [{ role: "user" as const, content: { type: "text" as const, text } }] };
}

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    "research-topic",
    {
      title: "Research a Topic",
      description: "Guide comprehensive research on a topic with structured results",
      argsSchema: z.object({
        topic: z.string().describe("Main topic to research"),
        depth: z.enum(["basic", "detailed"]).optional().describe("Research depth (basic or detailed)"),
        focus_areas: z.string().optional().describe("Specific areas to focus research on, comma-separated"),
      }),
    },
    ({ topic, depth = "basic", focus_areas }) => {
      const areas = list(focus_areas);
      const focusAreasText = areas.length > 0 ? `\nFocus specifically on these areas: ${areas.join(", ")}` : "";
      const depthText =
        depth === "detailed"
          ? "\nProvide detailed analysis and comprehensive coverage."
          : "\nProvide a basic overview and key points.";
      return userMessage(
        `Research the topic: ${topic}${focusAreasText}${depthText}\n\nOrganize the findings into:\n1. Overview\n2. Key Points\n3. Supporting Evidence\n4. Expert Opinions\n5. Conclusions`
      );
    }
  );

  server.registerPrompt(
    "compare-sources",
    {
      title: "Compare Sources",
      description: "Compare information from multiple sources on a topic",
      argsSchema: z.object({
        topic: z.string().describe("Topic to compare sources for"),
        min_sources: z.string().regex(/^\d+$/).optional().describe("Minimum number of sources to compare"),
      }),
    },
    ({ topic, min_sources = "3" }) =>
      userMessage(
        `Compare at least ${min_sources} different sources on: ${topic}\n\nAnalyze:\n1. Points of Agreement\n2. Differing Perspectives\n3. Source Credibility\n4. Supporting Evidence\n5. Synthesis of Findings`
      )
  );

  server.registerPrompt(
    "fact-check",
    {
      title: "Fact Check",
      description: "Verify a claim across multiple authoritative sources",
      argsSchema: z.object({
        claim: z.string().describe("Claim to verify"),
        thoroughness: z.enum(["quick", "thorough"]).optional().describe("Verification thoroughness (quick or thorough)"),
      }),
    },
    ({ claim, thoroughness = "quick" }) => {
      const depth =
        thoroughness === "thorough"
          ? "\nPerform a comprehensive fact-check using multiple authoritative sources."
          : "\nQuickly verify the main points using reliable sources.";
      return userMessage(
        `Fact check this claim: "${claim}"${depth}\n\nProvide:\n1. Verification Status\n2. Supporting Evidence\n3. Authoritative Sources\n4. Context\n5. Final Assessment`
      );
    }
  );

  server.registerPrompt(
    "news-analysis",
    {
      title: "Analyze News Coverage",
      description: "Analyze news coverage of a topic across sources",
      argsSchema: z.object({
        topic: z.string().describe("News topic to analyze"),
        time_range: z.string().optional().describe("Time range of coverage (e.g. 'past week')"),
        perspective: z.enum(["balanced", "all"]).optional().describe("Perspective (balanced or all)"),
      }),
    },
    ({ topic, time_range, perspective = "balanced" }) => {
      const timeFilter = time_range ? `\nFocus on coverage from: ${time_range}` : "";
      const perspectiveGuide =
        perspective === "all"
          ? "\nInclude all viewpoints and perspectives in the analysis."
          : "\nFocus on balanced, factual coverage from reliable sources.";
      return userMessage(
        `Analyze news coverage of: ${topic}${timeFilter}${perspectiveGuide}\n\nProvide:\n1. Coverage Overview\n2. Main Narratives\n3. Different Perspectives\n4. Potential Biases\n5. Key Takeaways`
      );
    }
  );

  server.registerPrompt(
    "technical-search",
    {
      title: "Technical Search",
      description: "Focused technical and programming search",
      argsSchema: z.object({
        query: z.string().describe("Technical query to search for"),
        tech_stack: z.string().optional().describe("Relevant technologies to focus on, comma-separated"),
        content_type: z.string().optional().describe("Type of content (docs, tutorials, issues)"),
      }),
    },
    ({ query, tech_stack, content_type = "all" }) => {
      const stack = list(tech_stack);
      const techContext = stack.length > 0 ? `\nFocus on: ${stack.join(", ")}` : "";
      const contentFocus = content_type !== "all" ? `\nPrioritize ${content_type} in the results.` : "";
      return userMessage(
        `Technical search for: ${query}${techContext}${contentFocus}\n\nOrganize results into:\n1. Best Practices\n2. Implementation Examples\n3. Common Issues\n4. Documentation References\n5. Community Insights`
      );
    }
  );
}
