
(function () {
    'use strict';

    const CATEGORY_MAP = {
        'hostel': 'Hostel',
        'mess-food': 'Mess Food',
        'academics': 'Academics',
        'wifi': 'Wi-Fi',
        'wi-fi': 'Wi-Fi',
        'campus-facilities': 'Campus Facilities',
        'placement': 'Placement',
        'suggestions': 'Suggestions',
        'other': 'Other'
    };

    function normalizeCategorySlug(cat) {
        if (!cat) return 'other';

        const slug = String(cat)
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '-');

        return slug === 'wi-fi' ? 'wifi' : slug;
    }

    function getCategoryLabel(cat) {
        const slug = normalizeCategorySlug(cat);

        return CATEGORY_MAP[slug] || String(cat || 'Other');
    }


    // 1. SUBMIT FEEDBACK — POST

    async function submitFeedback(feedbackData) {

        try {
            const response = await fetch('api/feedback', {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    title: feedbackData.title.trim(),
                    category: getCategoryLabel(feedbackData.category),
                    description: feedbackData.description.trim()
                })
            });

            const result = await response.json();

            if (!response.ok) {
                return {
                    success: false,
                    error: result.error || result.message || 'Submission failed.'
                };
            }

            return result;

        } catch (error) {
            return {
                success: false,
                error: 'Could not connect to the server.'
            };
        }
    }


    // 2. GET ALL FEEDBACK — GET

    async function getFeedback(filters) {

        const response = await fetch('api/feedback', {
            method: 'GET',
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error('Failed to load feedback.');
        }

        let items = await response.json();

        if (!Array.isArray(items)) {
            throw new Error('Invalid server response.');
        }

        // Keep IDs compatible with the frontend
        items = items.map(item => ({
            ...item,
            id: String(item.id),
            upvotes: item.upvotes ?? item.votes ?? 0
        }));

        const { category, search, sort } = filters || {};

        // Category filter
        if (category && category !== 'all') {
            items = items.filter(item =>
                normalizeCategorySlug(item.category) ===
                normalizeCategorySlug(category)
            );
        }

        // Search filter
        if (search && search.trim()) {

            const query = search.trim().toLowerCase();

            items = items.filter(item =>
                item.title.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query)
            );
        }

        // Sort by upvotes
        if (sort === 'upvotes') {
            items.sort((a, b) => b.upvotes - a.upvotes);
        }

        return items;
    }


    // 3. GET PREVIOUSLY VOTED IDs

    function getVotedIds() {

        try {
            const ids = JSON.parse(
                localStorage.getItem('cv_backend_voted') || '[]'
            );

            return Array.isArray(ids) ? ids.map(String) : [];

        } catch (error) {
            return [];
        }
    }


    // 4. UPVOTE FEEDBACK — POST

    async function upvoteFeedback(feedbackId) {

        const id = String(feedbackId);
        const votedIds = getVotedIds();

        if (votedIds.includes(id)) {
            return {
                success: false,
                error: 'Already voted.'
            };
        }

        try {
            const response = await fetch('api/vote', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    id: Number(id)
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                return {
                    success: false,
                    error: result.error || result.message || 'Upvote failed.'
                };
            }

            // Remember the vote in this browser
            try {
                const updatedIds = getVotedIds();

                if (!updatedIds.includes(id)) {
                    updatedIds.push(id);
                }

                localStorage.setItem(
                    'cv_backend_voted',
                    JSON.stringify(updatedIds)
                );
            } catch (error) {
                console.warn('Could not remember vote locally.');
            }

            return {
                success: true,
                newCount: result.newCount ?? result.votes
            };

        } catch (error) {
            return {
                success: false,
                error: 'Could not connect to the server.'
            };
        }
    }


    // 5. EXPOSE FUNCTIONS TO OTHER JS FILES

    window.CampusVoiceAPI = {
        submitFeedback,
        getFeedback,
        upvoteFeedback,
        getVotedIds,
        getCategoryLabel,
        normalizeCategorySlug
    };

})();
