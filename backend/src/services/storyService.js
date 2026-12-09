import Story from "../models/Story.js";

const CURATED_SEED_STORIES = [
    {
        emotionType: "love",
        title: "The Warmth in Everyday Check-Ins",
        content: [
            "Care rarely arrives with grand speeches. Most of the time, it shows up in a two-line message sent right before a busy morning or an unhurried question asking how someone actually slept.",
            "When we name affection out loud—without waiting for a birthday, milestone, or crisis—we remind the people around us that they are seen even on ordinary Tuesdays.",
            "Take a moment today to send a simple Love card to someone who quietly makes your week steadier. Small, consistent warmth builds the safest circles."
        ].join("\n\n")
    },
    {
        emotionType: "love",
        title: "Holding Space for the People Who Matter",
        content: [
            "Listening without rushing to fix things is one of the clearest forms of care. When a friend shares something heavy, presence often speaks louder than advice.",
            "The Hi Six principle of Love encourages intentional connection: choosing kindness, patience, and genuine attention in how we show up for our circle.",
            "Even a short note letting someone know you are thinking of them can turn an isolating afternoon into a shared one."
        ].join("\n\n")
    },
    {
        emotionType: "gratitude",
        title: "Noticing What Already Holds Us Up",
        content: [
            "When days feel packed with deadlines, it is easy to scan only for what is unfinished. Gratitude gently shifts our lens toward what is already working and who helped put it there.",
            "Research on positive expression shows that writing down a specific reason we feel grateful—rather than a vague thank-you—deepens both our own mood and our sense of belonging.",
            "Try naming one quiet effort someone made this week that smoothed your path, and share that Gratitude openly."
        ].join("\n\n")
    },
    {
        emotionType: "gratitude",
        title: "The Ripple Effect of Shared Gratitude",
        content: [
            "Gratitude rarely stops with the person who receives it. When someone hears that their patience or honesty mattered, they are far more likely to extend that same generosity forward.",
            "Inside a circle, celebrating small moments of support keeps collaboration grounded in trust rather than pressure.",
            "Pause before closing your day and note one conversation, meal, or gesture you would miss if it weren't there tomorrow."
        ].join("\n\n")
    },
    {
        emotionType: "apology",
        title: "Why Honest Apologies Strengthen Trust",
        content: [
            "An apology is not about losing face; it is about valuing the relationship more than your ego. A clear, unguarded 'I'm sorry' clears the air far faster than silent distance.",
            "The strongest apologies stay specific: acknowledge what happened, recognise how it felt on the other side, and avoid hiding behind excuses.",
            "Making repair normal inside a circle teaches everyone that mistakes are survivable and honesty is safe."
        ].join("\n\n")
    },
    {
        emotionType: "apology",
        title: "Starting Fresh After a Tough Moment",
        content: [
            "Even close friends and teammates misread tone or speak too quickly under stress. What defines a healthy connection is not perfection, but willingness to mend.",
            "Reaching out first with an Apology gesture signals care and maturity. It gives the other person room to be heard without having to carry frustration alone.",
            "If something has been sitting unresolved on your mind, a thoughtful message today can reopen the door."
        ].join("\n\n")
    },
    {
        emotionType: "appreciation",
        title: "Seeing the Invisible Effort",
        content: [
            "Behind every smooth project or welcoming gathering is someone who noticed the details nobody asked them to handle—cleaning up, following up, or keeping spirits steady.",
            "Appreciation focuses on character and effort, not just outcomes. Telling someone 'I noticed how much care you put into that' validates the work behind the scenes.",
            "Look around your circle today: who quietly keeps things moving without asking for applause?"
        ].join("\n\n")
    },
    {
        emotionType: "appreciation",
        title: "Celebrating Progress, Not Only Perfection",
        content: [
            "Waiting until everything is flawless before offering encouragement leaves people running on empty. Recognizing steady progress fuels momentum when tasks feel steep.",
            "Sending an Appreciation card spotlights the strengths someone brings—their calm under pressure, humor, or reliability.",
            "Words of recognition take less than a minute to write and stay with someone all week."
        ].join("\n\n")
    },
    {
        emotionType: "mindfulness",
        title: "Three Breaths Before the Next Notification",
        content: [
            "Modern days move at the speed of incoming alerts. Without deliberate pauses, hours blur together and stress accumulates before we even notice our shoulders are tense.",
            "Mindfulness does not require an empty hour or a quiet mountaintop. It starts with three slow breaths, dropping your shoulders, and noticing how you feel right now.",
            "Sharing a Mindfulness reminder with a friend is an invitation for both of you to slow down and arrive in the present moment."
        ].join("\n\n")
    },
    {
        emotionType: "mindfulness",
        title: "Naming Emotions Without Judgment",
        content: [
            "Mindful awareness begins with curiosity instead of criticism. Whether today feels energizing, tired, or scattered, naming your emotional state softens its grip.",
            "When we pause to check in with ourselves first, our messages to others become kinder, clearer, and more intentional.",
            "Take a quiet minute right now to notice one positive thing in your immediate surroundings."
        ].join("\n\n")
    },
    {
        emotionType: "thank_you",
        title: "The Power of a Specific Thank You",
        content: [
            "Saying 'thanks' as a reflex is polite, but saying 'thank you for staying on that call with me until I felt ready' lands deeply.",
            "Specificity proves attention. It tells the other person that their time, kindness, or advice made a real difference in your day.",
            "Think of one person who helped you get through this week and send them a Thank you card with the exact detail you remember."
        ].join("\n\n")
    },
    {
        emotionType: "thank_you",
        title: "Closing the Loop With Gratitude",
        content: [
            "How often do we accept help, plan to thank someone properly later, and let the week carry us away? Returning to say Thank you closes the loop with warmth.",
            "Even a belated note carries genuine weight when it is heartfelt and personal.",
            "A single sincere Thank you can brighten the whole tone of someone's afternoon."
        ].join("\n\n")
    }
];

let seedPromise = null;

export async function ensureCuratedStories(authorId) {
    if (!authorId) return;
    if (seedPromise) {
        await seedPromise;
        return;
    }
    seedPromise = (async () => {
        const existingCount = await Story.countDocuments({ isCurated: true });
        if (existingCount > 0) return;

        const now = Date.now();
        const docs = CURATED_SEED_STORIES.map((story, idx) => {
            const stamp = new Date(now - (CURATED_SEED_STORIES.length - idx) * 3600 * 1000);
            return {
                authorId,
                title: story.title,
                content: story.content,
                emotionType: story.emotionType,
                visibility: "public",
                isCurated: true,
                createdAt: stamp,
                updatedAt: stamp
            };
        });
        await Story.insertMany(docs);
    })();

    try {
        await seedPromise;
    } finally {
        seedPromise = null;
    }
}

export function serializeStory(story, includeFullContent = false) {
    const content = story.content || "";
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    const readTimeMinutes = Math.max(1, Math.ceil(words / 180));
    const firstParagraph = content.split(/\n\s*\n/)[0] || content;
    const excerpt = firstParagraph.length > 180
        ? `${firstParagraph.slice(0, 177).trimEnd()}...`
        : firstParagraph;
    const authorName = story.authorId && typeof story.authorId === "object"
        ? (story.authorId.displayName || story.authorId.name || "FeelTok Editorial")
        : "FeelTok Editorial";

    return {
        _id: story._id,
        title: story.title,
        emotionType: story.emotionType,
        visibility: story.visibility,
        isCurated: story.isCurated,
        authorName,
        excerpt,
        readTimeMinutes,
        createdAt: story.createdAt,
        updatedAt: story.updatedAt,
        ...(includeFullContent ? { content } : {})
    };
}
