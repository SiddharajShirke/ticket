/**
 * GENERATED FILE. DO NOT EDIT BY HAND.
 * Source: contracts/openapi/fieldserve.v1.yaml (read-only copy of backend contract C1).
 * Regenerate with: npm run gen:api
 * CI fails if this file differs from a fresh generation.
 */

export interface paths {
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Liveness check */
        get: operations["getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/webhooks/ticket-created": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Signed webhook from the service system (C9). Queues the triage job. */
        post: operations["receiveTicketCreated"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Customer uses registered phone and email; staff use email and password */
        post: operations["login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/passkey/options": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** What the authenticator must sign (or register) for the second step */
        post: operations["passkeyOptions"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/passkey/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** The authenticator's answer; the session starts here */
        post: operations["passkeyVerify"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** New access token from the httpOnly refresh cookie */
        post: operations["refreshToken"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** End the session and clear the refresh cookie */
        post: operations["logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Current user */
        get: operations["getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/dev-login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** DEV PROFILE ONLY. Token for any role. Not mounted in production. */
        post: operations["devLogin"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/config/runtime": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Flags, languages and limits for the app */
        get: operations["getRuntimeConfig"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/config/{key}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                key: components["parameters"]["ConfigKey"];
            };
            cookie?: never;
        };
        get: operations["getConfigValue"];
        /** Change a config value (audited, versioned, hot reload within 60 s) */
        put: operations["putConfigValue"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chat/threads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The customer's earlier conversations (history). A new chat starts empty; call this only when history is opened. */
        get: operations["listChatThreads"];
        put?: never;
        post: operations["createChatThread"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chat/latest": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The customer's unfinished conversation, if there is one */
        get: operations["getLatestChat"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chat/threads/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getChatThread"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chat/threads/{id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postChatMessage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chat/threads/{id}/stream": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** SSE stream. Events are described in SseEvent. */
        get: operations["streamChatThread"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/customer/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listCustomerTickets"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTickets"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tickets/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTicket"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tickets/{id}/timeline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTicketTimeline"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tickets/{id}/dispatch": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** The lead sends an escalated ticket to an engineer */
        post: operations["dispatchTicket"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tickets/{id}/feedback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postTicketFeedback"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/approvals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listApprovals"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/approvals/{id}/decide": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["decideApproval"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/jobs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listEngineerJobs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/calendar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The engineer's accepted jobs by day, with the jobs that have no visit time yet */
        get: operations["getEngineerCalendar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/jobs/{id}/visit-pack": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getVisitPack"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/offers/{id}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["acceptOffer"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/offers/{id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["rejectOffer"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/decline-categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listDeclineCategories"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/hold-categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listHoldCategories"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/jobs/{id}/hold": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["holdJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/jobs/{id}/resume": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["resumeJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/jobs/{id}/hand-back": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["handBackJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/reassignments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listReassignments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/tickets/{id}/engineers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listEligibleEngineers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/tickets/{id}/reassign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["reassignTicket"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/jobs/{id}/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["startJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/copilot/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["createCopilotSession"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/copilot/sessions/{id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postCopilotMessage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/copilot/sessions/{id}/stream": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["streamCopilotSession"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/copilot/actions/{id}/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** The engineer confirms a proposed action */
        post: operations["confirmCopilotAction"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/notes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postJobNotes"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/draft-log": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["draftJobLog"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/confirm-log": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmJobLog"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/verify-asset": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** The scanned or typed code must be the machine of this work order */
        post: operations["verifyJobAsset"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/request-review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Notify the customer to review the completed job */
        post: operations["requestReview"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Customer rates the job and says whether the problem is fixed */
        post: operations["reviewJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/jobs/{id}/fix-failed": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["reportFixFailed"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/uploads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Upload one image (JPEG or PNG) for a ticket; it is checked, re-encoded as a clean JPEG and stored privately
         * @description multipart/form-data. The file type is read from its content, never from the name or Content-Type.
         *     The stored file is always a new JPEG without EXIF, GPS or other metadata. Limits come from C5
         *     (images.max_upload_mb, images.max_pixels). Errors: 413 too large, 415 not a JPEG or PNG,
         *     422 empty, corrupt or too many pixels, 403 no access to the ticket, 404 ticket not found,
         *     503 storage unavailable.
         */
        post: operations["createUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/uploads/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getUpload"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/uploads/{id}/link": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Short-lived, read-only HTTPS link to the stored JPEG (expiry from C5 images.link_ttl_seconds). Never stored or logged. */
        get: operations["getUploadLink"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineers/{id}/availability": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Shifts of the next days; an engineer sees only their own */
        get: operations["getEngineerAvailability"];
        /** Set one day as a shift or as off; an engineer changes only their own */
        put: operations["setEngineerAvailability"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/engineer/profile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The signed-in engineer's own role, certificates and products, read only */
        get: operations["getEngineerProfile"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tool-gateway/context": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The tools, their inputs and who may run them */
        get: operations["getToolGatewayContext"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tool-gateway/execute": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Run one tool through the gateway; a repeat of the same key returns the first answer */
        post: operations["executeTool"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/customer/assets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The signed-in customer's own equipment */
        get: operations["listMyAssets"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tickets/{id}/seen-before": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Earlier repairs of the same fault, proven fixes and what was already tried */
        get: operations["getSeenBefore"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/board": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getLeadBoard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/metrics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Quality numbers counted from closed jobs */
        get: operations["getLeadMetrics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/reports/weekly": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** What the system did by itself in the last seven days */
        get: operations["getWeeklyReport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/analytics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Chat, speed, rating and learning numbers counted from the database */
        get: operations["getLeadAnalytics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/lead/exceptions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listLeadExceptions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/audit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAudit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/audit/{id}/undo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["undoAudit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/learning/report": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read-only */
        get: operations["getLearningReport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/learning/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The lead's Learning page: funnel, cases, fast path and breaker, answers by tier, suggestions. Read only. */
        get: operations["getLearningOverview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/learning/cases": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Recently learned fixes, read only */
        get: operations["listLearnedCases"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/learning/approvals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Learned fixes and lessons waiting for the lead */
        get: operations["listLearnedFixes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/learning/approvals/{id}/decide": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Approve (publish) or reject a learned fix or lesson */
        post: operations["decideLearnedFix"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listUsers"];
        put?: never;
        post: operations["createUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/users/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["updateUser"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/certifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Certification lookup. Filter by engineer; valid_only drops expired ones. */
        get: operations["listCertifications"];
        put?: never;
        post: operations["createCertification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/certifications/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["updateCertification"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/contacts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listContacts"];
        put?: never;
        post: operations["createContact"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/contacts/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["updateContact"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/jobs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Background jobs, newest first. Filter by status to find dead-lettered jobs. */
        get: operations["listJobs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/jobs/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Status of one background job */
        get: operations["getJob"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/documents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listKbDocuments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/documents/{doc_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Take a document out of search (kept; can be restored). Learned cases built on it become stale. */
        delete: operations["removeKbDocument"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/documents/{doc_id}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Put a removed document back into search (the undo of removeKbDocument) */
        post: operations["restoreKbDocument"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/uploads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register a knowledge document and start ingestion */
        post: operations["createKbUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/ingestion-runs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List knowledge document ingestion status */
        get: operations["listIngestionRuns"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/ingestion-runs/{run_id}/retry": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Load a failed upload again (same file, same details) */
        post: operations["retryIngestionRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/sections/{chunk_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getKbSection"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/kb/retrieval-logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listRetrievalLogs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The caller's own notifications, newest first */
        get: operations["listNotifications"];
        put?: never;
        /** Send an in-app notification to one user */
        post: operations["createNotification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notifications/{id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["markNotificationRead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notifications/stream": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Unread notifications, then new ones live for `wait` seconds, then done. Reconnect to keep listening. */
        get: operations["streamNotifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sync/batch": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Offline queue replay. Idempotent per op_id. */
        post: operations["syncBatch"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Health: {
            /** @enum {string} */
            status: "ok" | "degraded";
            /** @enum {string} */
            database?: "connected" | "unreachable" | "not configured";
        };
        Problem: {
            type: string;
            title: string;
            status: number;
            detail?: string | null;
            instance?: string;
            errors?: Record<string, never>[];
        };
        Page: {
            items: unknown[];
            next_cursor?: string | null;
        };
        /**
         * @description One SSE message. event is one of: token (partial answer text), message (final message),
         *     citation, status (ticket status change), notification, ping, error, done.
         */
        SseEvent: {
            /** @enum {string} */
            event: "token" | "message" | "citation" | "status" | "notification" | "ping" | "error" | "done";
            data: Record<string, never>;
            id?: string;
        };
        LoginRequest: {
            email: string;
            /** @description Required with email for customer login */
            phone?: string | null;
            /** @description Required for staff login */
            password?: string | null;
            /** @description Login entry role */
            role?: string | null;
        };
        DevLoginRequest: {
            /** @description Role name (roles are data). Default roles: customer, engineer, lead. */
            role: string;
        };
        /** @description Either the tokens (access_token...) or, when a passkey must still be confirmed, mfa_required with an mfa_token. */
        LoginResult: {
            access_token?: string;
            /** @enum {string} */
            token_type?: "bearer";
            expires_in?: number;
            role?: string;
            mfa_required?: boolean;
            /** @description Short-lived. Give it to /auth/passkey/options. */
            mfa_token?: string;
            /** @description True when the person has no passkey yet and must register one now. */
            enroll?: boolean;
        };
        PasskeyOptionsRequest: {
            mfa_token: string;
        };
        PasskeyOptions: {
            step_token: string;
            /** @enum {string} */
            kind: "register" | "authenticate";
            /** @description WebAuthn creation or request options (JSON form). */
            options: Record<string, never>;
        };
        PasskeyVerifyRequest: {
            step_token: string;
            /** @description The authenticator's answer, with binary fields base64url encoded. */
            credential: Record<string, never>;
        };
        TokenResponse: {
            access_token: string;
            /** @enum {string} */
            token_type: "bearer";
            expires_in: number;
            role: string;
        };
        Me: {
            user_id: string;
            role: string;
            name: string;
            email?: string | null;
            phone?: string | null;
            engineer_id?: string | null;
            permissions?: string[];
        };
        UserWrite: {
            name: string;
            role: string;
            email?: string | null;
            phone?: string | null;
            active?: boolean;
        };
        UserPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Me"][];
        };
        Job: {
            job_id: string;
            type: string;
            /** @enum {string} */
            status: "queued" | "running" | "done" | "failed" | "dead";
            attempts: number;
            last_error?: string | null;
            /** Format: date-time */
            run_after?: string;
            /** Format: date-time */
            created_at?: string;
            /** Format: date-time */
            updated_at?: string;
        };
        JobPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Job"][];
        };
        RuntimeConfig: {
            flags: {
                [key: string]: boolean;
            };
            languages: string[];
            limits: {
                [key: string]: number;
            };
        };
        ConfigValue: {
            key: string;
            value: unknown;
            version: number;
            /** Format: date-time */
            updated_at?: string;
        };
        ConfigUpdate: {
            value: unknown;
            reason?: string;
        };
        ChatThreadCreate: {
            language?: string;
        };
        ChatThread: {
            thread_id: string;
            ticket_id?: string | null;
            language?: string;
            /** Format: date-time */
            created_at: string;
        };
        ChatThreadSummary: {
            thread_id: string;
            ticket_id?: string | null;
            /** Format: date-time */
            created_at: string;
            messages: number;
            /** @description The customer's first words, shortened */
            first_message?: string;
        };
        ChatThreadPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["ChatThreadSummary"][];
        };
        ChatMessageCreate: {
            text: string;
            language?: string;
            upload_ids?: string[];
        };
        ChatMessage: {
            message_id: string;
            thread_id: string;
            /** @enum {string} */
            role: "user" | "assistant" | "system";
            text: string;
            text_en?: string | null;
            /** Format: date-time */
            created_at: string;
        };
        ChatThreadDetail: components["schemas"]["ChatThread"] & {
            messages?: components["schemas"]["ChatMessage"][];
        };
        ProductModel: {
            model_id: string;
            name: string;
            family: string;
        };
        RootCause: {
            root_cause_id: string;
            description: string;
            typical_fix: string;
            typical_hours: number;
        };
        FaultCode: {
            fault_id: string;
            model_id: string;
            code: string;
            title: string;
            severity: string;
            root_causes: components["schemas"]["RootCause"][];
        };
        Site: {
            site_id: string;
            address: string;
            lat: number;
            lon: number;
        };
        Customer: {
            customer_id: string;
            name: string;
            sites: components["schemas"]["Site"][];
        };
        Asset: {
            asset_id: string;
            site_id: string;
            model_id: string;
            serial_no: string;
            qr_code?: string;
            /** Format: date */
            install_date?: string;
        };
        Contact: {
            contact_id: string;
            customer_id: string;
            name: string;
            email: string;
            phone: string;
            is_signoff: boolean;
            /** @description true means a fake value to replace with the teammate's own contact */
            "x-placeholder"?: boolean;
        };
        Engineer: {
            engineer_id: string;
            depot_id: string;
            name: string;
            email: string;
            phone: string;
            skills: string[];
            "x-placeholder"?: boolean;
        };
        Ticket: {
            ticket_id: string;
            customer_id: string;
            asset_id: string;
            fault_id?: string | null;
            /** @description One of the states in spec/states.yaml (C4) */
            status: string;
            /** @description Values come from config (priority policy) */
            priority: string;
            summary?: string;
            /** @description What the customer told the Intake agent, one line per question */
            description?: string;
            /** @description who has the job */
            engineer_name?: string;
            /** Format: date-time */
            created_at: string;
        };
        TicketPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Ticket"][];
        };
        TicketEvent: {
            event_id: string;
            ticket_id: string;
            type: string;
            payload?: Record<string, never>;
            /** Format: date-time */
            at: string;
        };
        TicketEventPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["TicketEvent"][];
        };
        Feedback: {
            rating: number;
            comment?: string;
        };
        WorkOrder: {
            wo_id: string;
            ticket_id: string;
            engineer_id?: string | null;
            status: string;
            est_cost?: number;
            est_hours?: number;
            /** Format: date-time */
            scheduled_at?: string | null;
            /** @description What the ticket is about */
            summary?: string;
            /** @description Set when the job is offered to this engineer and not yet answered. Use it to accept or reject. */
            offer_id?: string;
            /** Format: date-time */
            offer_expires_at?: string;
        };
        CalendarJob: {
            wo_id: string;
            ticket_id: string;
            status: string;
            summary?: string | null;
            priority?: string | null;
            serial_no?: string | null;
            address?: string | null;
            /** Format: date-time */
            scheduled_at?: string | null;
        };
        EngineerCalendar: {
            days: {
                /** Format: date */
                date: string;
                jobs: components["schemas"]["CalendarJob"][];
            }[];
            unscheduled: components["schemas"]["CalendarJob"][];
        };
        EngineerProfile: {
            engineer_id: string;
            name: string;
            email?: string | null;
            phone?: string | null;
            role?: string | null;
            level?: number | null;
            years_experience?: number | null;
            depot?: string | null;
            open_jobs: number;
            certifications: {
                cert_code: string;
                name: string;
                issuer?: string | null;
                cert_no?: string | null;
                /** Format: date */
                issued_on?: string | null;
                /** Format: date */
                expires_on?: string | null;
                expired: boolean;
            }[];
            products: {
                model_id: string;
                name: string;
                /** Format: date */
                certified_until?: string | null;
                expired: boolean;
            }[];
        };
        ToolContext: {
            role: string;
            tools: {
                name: string;
                description: string;
                input_schema: {
                    [key: string]: unknown;
                };
                allowed_roles: string[];
                permission: string;
                mcp_server: string;
                available: boolean;
                allowed: boolean;
            }[];
        };
        ToolRequest: {
            tool: string;
            input: {
                [key: string]: unknown;
            };
            idempotency_key: string;
        };
        ToolResult: {
            tool: string;
            status: string;
            replayed: boolean;
            idempotency_key: string;
            result: {
                [key: string]: unknown;
            };
        };
        AvailabilityDay: {
            /** Format: date */
            date: string;
            working: boolean;
            /** @description HH:MM; the default shift start when left out */
            start?: string;
            /** @description HH:MM; the default shift end when left out */
            end?: string;
        };
        Availability: {
            engineer_id: string;
            days: components["schemas"]["AvailabilityDay"][];
        };
        WorkOrderPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["WorkOrder"][];
        };
        JobReview: {
            stars: number;
            text?: string | null;
            fixed: boolean;
        };
        ReviewRequestAccepted: {
            accepted: boolean;
            /** Format: date-time */
            deadline_at: string;
        };
        Approval: {
            approval_id: string;
            ticket_id: string;
            kind: string;
            status: string;
            est_cost?: number;
            /** Format: date-time */
            due_at?: string | null;
        };
        ApprovalPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Approval"][];
        };
        ApprovalDecision: {
            /** @enum {string} */
            decision: "approve" | "reject" | "hold";
            note?: string;
        };
        Offer: {
            offer_id: string;
            wo_id: string;
            engineer_id?: string;
            status: string;
            /** Format: date-time */
            expires_at?: string | null;
        };
        OfferReject: {
            /** @description One of GET /engineer/decline-categories. */
            category: string;
            reason: string;
        };
        EligibleEngineers: {
            items: {
                engineer_id: string;
                name?: string | null;
                /** Format: date-time */
                free_from?: string | null;
                distance_km?: number | null;
                open_jobs?: number;
                same_fault_jobs?: number;
                declined_recently?: number;
                expired_recently?: number;
            }[];
        };
        DeclineCategories: {
            categories: string[];
        };
        Reassignment: {
            ticket_id: string;
            summary: string;
            status: string;
            priority?: string | null;
            offers: {
                offer_id: string;
                engineer_id: string;
                engineer_name?: string | null;
                status: string;
                category?: string | null;
                reason?: string | null;
                chosen_why?: string | null;
                /** Format: date-time */
                created_at?: string | null;
                /** Format: date-time */
                ended_at?: string | null;
                /** Format: date-time */
                expires_at?: string | null;
            }[];
        };
        ReassignmentPage: {
            items: components["schemas"]["Reassignment"][];
            next_cursor?: string | null;
        };
        VisitPack: {
            wo_id: string;
            procedure: components["schemas"]["Citation"][];
            parts: Record<string, never>[];
            tools: string[];
            est_hours: number;
            priority?: string;
            /** Format: date-time */
            sla_due_at?: string | null;
        };
        Citation: {
            /** @description doc:section:chunk */
            chunk_id: string;
            doc_id: string;
            section_ref: string;
            doc_type: string;
            title?: string;
            quote?: string;
        };
        CopilotSessionCreate: {
            wo_id?: string;
        };
        CopilotSession: {
            session_id: string;
            wo_id?: string | null;
            /** Format: date-time */
            created_at: string;
        };
        CopilotMessage: {
            message_id: string;
            session_id: string;
            /** @enum {string} */
            role: "user" | "assistant";
            text: string;
            citations?: components["schemas"]["Citation"][];
            /** @description true when an official safety procedure is shown as written */
            safety_verbatim?: boolean;
            actions?: components["schemas"]["CopilotAction"][];
            /**
             * @description Which step answered. Only on assistant messages. tier1: a proven fix for this model and fault code. tier2: a proven fix found by meaning. tier3: manuals and procedures. facts_only: the job records only, or the model was too slow. no_answer: nothing found or the answer was blocked.
             * @enum {string}
             */
            tier?: "tier1" | "tier2" | "tier3" | "facts_only" | "no_answer";
        };
        CopilotAction: {
            proposal_id: string;
            /** @enum {string} */
            tool: "start_visit" | "open_finish";
            label: string;
            /** @enum {string} */
            status: "proposed" | "confirmed";
            wo_id?: string;
        };
        KbChunk: {
            chunk_id: string;
            doc_id: string;
            section_ref: string;
            doc_type: string;
            product_id?: string;
            acl_role: string;
            version?: string;
            title?: string;
            text: string;
        };
        KbDocument: {
            doc_id: string;
            doc_type: string;
            title: string;
            product_id?: string;
            version?: string;
            status: string;
            /** @description who may read it: engineer, restricted, lead or public */
            acl_role?: string;
            /** @description certificates needed for a restricted document; empty means worked out from the product's repairs */
            required_certs?: string[];
            /** @description after remove or restore: learned cases that were marked stale because of it */
            stale_cases?: string[];
        };
        KbDocumentPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["KbDocument"][];
        };
        KbUploadRequest: {
            /** @enum {string} */
            doc_type: "manual" | "sop" | "bulletin";
            title: string;
            product_id: string;
            /** @description .pdf, .md, .txt or .html; every file goes through the ingestion pipeline */
            file_name?: string;
            /** @description the file itself */
            content_base64?: string;
            /** @enum {string} */
            acl_role?: "public" | "engineer" | "restricted" | "lead";
            /** @description certificates an engineer needs to read a restricted document */
            required_certs?: string[];
            /** @description an active document this file replaces; it keeps its id and gets the next version */
            replaces_doc_id?: string;
        };
        IngestionRun: {
            run_id: string;
            status: string;
            /** Format: date-time */
            started_at: string;
            /** Format: date-time */
            finished_at: string | null;
            doc_id?: string;
            title?: string;
            file_name?: string;
            /** @description what the pipeline did with the file (loaded, unchanged, failed); empty while waiting */
            result?: string | null;
            /** @description parse, chunk, tag, embed, write or start */
            failed_step?: string | null;
            /** @description why it failed; safe to show */
            reason?: string | null;
            /** @description sections of the file with no text */
            empty_sections?: string[];
            can_retry?: boolean;
            counts: {
                documents?: number;
                chunks?: number;
                removed?: number;
            };
        };
        IngestionRunPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["IngestionRun"][];
        };
        RetrievalLog: {
            log_id: string;
            query: string;
            tier?: string;
            hits?: number;
            latency_ms?: number;
            /** Format: date-time */
            at: string;
        };
        RetrievalLogPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["RetrievalLog"][];
        };
        ResolvedCase: {
            case_id: string;
            ticket_id: string;
            /** @enum {string} */
            status: "candidate" | "probation" | "active" | "demoted" | "quarantined";
            fingerprint: string;
            fault_id: string;
            fix: string;
            hours?: number;
            /**
             * @description case: a fix that worked; lesson: a pitfall learned from a fix that failed (then case_id holds the lesson id and fix its text)
             * @enum {string}
             */
            kind?: "case" | "lesson";
            /** @description For the lead: a safety-critical lesson, or one that contradicts a proven fix (K12) */
            note?: string;
        };
        LearnedFixes: {
            items: components["schemas"]["ResolvedCase"][];
        };
        MyAssets: {
            items: {
                asset_id: string;
                serial_no?: string | null;
                qr_code?: string | null;
                model_id?: string | null;
                model_name?: string | null;
                address?: string | null;
                response_hours?: number | null;
            }[];
        };
        SeenBefore: {
            /** @description earlier closed jobs with this fault */
            times: number;
            past_repairs: {
                fix?: string;
                hours?: number | null;
                closed_at?: string | null;
                ticket_id?: string | null;
                wo_id?: string | null;
                problem?: string | null;
                /** @description who did the repair */
                engineer_name?: string | null;
                root_cause?: string | null;
                serial_no?: string | null;
                parts_used?: string[];
            }[];
            worked: {
                case_id?: string;
                fix?: string;
                successes?: number;
                failures?: number;
                occurrences?: number;
                caution?: boolean;
                confidence?: number;
            }[];
            failed: {
                fix?: string;
                note?: string;
            }[];
            already_tried: {
                fix?: string;
                note?: string;
            }[];
            /** @description Approved lessons for this fault: fixes that did not work, and why (K6). */
            pitfalls?: {
                lesson_id?: string;
                text?: string;
            }[];
        };
        JobNotes: {
            text: string;
            upload_ids?: string[];
        };
        DraftLog: {
            summary: string;
            root_cause_id?: string | null;
            /** @description what caused the fault, in the words of the engineer */
            root_cause?: string;
            parts_used?: Record<string, never>[];
            hours?: number;
        };
        FixFailed: {
            reason: string;
            actual_fix?: string;
        };
        UploadCreate: {
            /**
             * Format: binary
             * @description The image. JPEG or PNG, checked by content.
             */
            file: string;
            /** @description Ticket the image is evidence for. Letters, digits, '-' and '_' only. */
            ticket_id: string;
            /**
             * @description Default: customer for a customer, before for an engineer. Customers may only send customer.
             * @enum {string}
             */
            kind?: "customer" | "before" | "after";
            consent?: boolean;
        };
        Upload: {
            upload_id: string;
            kind: string;
            /** @description stored once the clean JPEG is saved */
            status: string;
            ticket_id?: string | null;
            caption?: string | null;
            /** @description As sent by the client, cleaned. Display only; never used as a path. */
            original_filename?: string | null;
            /** @description Type of the STORED file: always image/jpeg */
            content_type?: string;
            /** @description Type found from the uploaded bytes: image/jpeg or image/png */
            original_content_type?: string;
            /** @description Size of the stored JPEG */
            size_bytes?: number;
            original_size_bytes?: number;
            /** @description SHA-256 of the stored JPEG (hex) */
            sha256?: string;
            /** @description SHA-256 of the uploaded bytes (hex) */
            original_sha256?: string;
            width?: number;
            height?: number;
            created_by?: string | null;
            /** Format: date-time */
            created_at?: string;
        };
        UploadLink: {
            upload_id?: string;
            url: string;
            /** Format: date-time */
            expires_at: string;
            /** @description Seconds until the link stops working */
            expires_in?: number;
        };
        LeadBoard: {
            columns: {
                status: string;
                tickets: components["schemas"]["Ticket"][];
            }[];
        };
        ExceptionItem: {
            exception_id: string;
            ticket_id: string;
            reason: string;
            /** Format: date-time */
            at?: string;
        };
        ExceptionPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["ExceptionItem"][];
        };
        AuditEntry: {
            audit_id: string;
            actor: string;
            action: string;
            before?: Record<string, never> | null;
            after?: Record<string, never> | null;
            undoable?: boolean;
            /** Format: date-time */
            at: string;
        };
        AuditPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["AuditEntry"][];
        };
        LearningOverview: {
            /** @description Count per status (candidate, probation, active, demoted, quarantined), stale, lessons_waiting, lessons_active */
            funnel: {
                [key: string]: number;
            };
            cases: {
                case_id: string;
                status: string;
                fix?: string | null;
                successes?: number;
                failures?: number;
                caution?: boolean;
            }[];
            fast_path: {
                enabled?: boolean;
                disagreement?: {
                    tier?: string;
                    runs?: number;
                    disagreement?: number;
                    fast_ms?: number;
                    full_ms?: number;
                }[];
                window_days?: number;
                failure_limit?: number;
                followed?: number;
                failed?: number;
                failure_rate?: number;
                last_switched_off?: {
                    at?: string | null;
                    reason?: string | null;
                } | null;
            };
            /** @description Copilot answers of the last 30 days per tier */
            answers_by_tier: {
                [key: string]: number;
            };
            suggestions: {
                threshold: {
                    current: number;
                    suggested?: number | null;
                    based_on: number;
                    why: string;
                };
                duplicates: {
                    case_id?: string;
                    similar_to?: string;
                    similarity?: number;
                    /** @description same or different; empty when no model is selected */
                    model_says?: string | null;
                }[];
            };
            /** Format: date-time */
            generated_at?: string;
        };
        LearningReport: {
            counts: {
                [key: string]: number;
            };
            /** Format: date-time */
            generated_at?: string;
        };
        Certification: {
            cert_id?: string;
            engineer_id: string;
            model_id: string;
            /** Format: date */
            expires_on: string;
        };
        CertificationPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Certification"][];
        };
        ContactPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Contact"][];
        };
        Notification: {
            notification_id: string;
            user_id?: string;
            /** @enum {string} */
            kind: "ticket_done" | "approval_needed" | "escalation" | "ticket_created" | "ticket_resolved" | "job_assigned" | "job_done" | "review.requested" | "job_on_hold" | "job_resumed";
            text: string;
            /** @description ticket_id (and wo_id, when a work order exists) when the notice is about a ticket: open it when the notice is tapped. */
            payload?: Record<string, never>;
            read?: boolean;
            /** Format: date-time */
            created_at: string;
        };
        NotificationCreate: {
            user_id: string;
            /** @enum {string} */
            kind: "ticket_done" | "approval_needed" | "escalation" | "ticket_created" | "ticket_resolved" | "job_assigned" | "job_done" | "review.requested" | "job_on_hold" | "job_resumed";
            text: string;
            payload?: Record<string, never>;
        };
        NotificationPage: components["schemas"]["Page"] & {
            items?: components["schemas"]["Notification"][];
        };
        LeadMetrics: {
            closed_jobs: number;
            first_time_fix_rate?: number | null;
            average_rating?: number | null;
            ratings: number;
            average_hours_to_close?: number | null;
        };
        LatestChat: {
            thread_id?: string | null;
        };
        LearnedCases: {
            items: {
                case_id: string;
                status: string;
                fix?: string | null;
                successes?: number;
                failures?: number;
                caution?: boolean;
            }[];
        };
        LeadAnalytics: {
            chats_started: number;
            chats_with_ticket: number;
            drop_offs: {
                step: string;
                chats: number;
            }[];
            minutes_to_ticket?: number | null;
            ratings_by_week: {
                week: string;
                stars: number;
                ratings: number;
            }[];
            fast_path_hits: number;
            shadow_disagreement?: number | null;
            cases: number;
            duplicates_linked: number;
            repeat_faults: number;
            proof_flags: number;
            evaluation?: {
                [key: string]: unknown;
            } | null;
        };
        AssetCheck: {
            matched: boolean;
        };
        WeeklyReport: {
            /** Format: date-time */
            since: string;
            tickets_raised: number;
            tickets_closed: number;
            sent_to_lead: number;
            cases_learned: number;
            cases_withdrawn: number;
            suggestions_made: number;
            ai_cost: number;
        };
        SyncBatch: {
            /** Format: date-time */
            client_time?: string;
            items: {
                op_id: string;
                type: string;
                payload: Record<string, never>;
                /** Format: date-time */
                client_time?: string;
            }[];
        };
        SyncResult: {
            /** Format: date-time */
            server_time: string;
            results: {
                op_id: string;
                /** @enum {string} */
                outcome: "applied" | "duplicate" | "rejected" | "superseded";
                detail?: string;
            }[];
        };
    };
    responses: {
        /** @description Error (RFC 7807) */
        Problem: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description Tokens. The refresh token is set as an httpOnly cookie, never in the body. */
        TokenResponse: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["TokenResponse"];
            };
        };
        /** @description Server-sent events (text/event-stream). Each event data is JSON, see SseEvent. */
        Sse: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "text/event-stream": string;
            };
        };
    };
    parameters: {
        /** @description Same key + same body returns the first response. Accepted on every write. */
        IdempotencyKey: string;
        PathId: string;
        ConfigKey: string;
        Limit: number;
        Cursor: string;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Health"];
                };
            };
        };
    };
    receiveTicketCreated: {
        parameters: {
            query?: never;
            header: {
                "X-FieldServe-Signature": string;
                "X-FieldServe-Timestamp": string;
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    event: "ticket.created";
                    ticket_id: string;
                    /** Format: date-time */
                    created_at: string;
                };
            };
        };
        responses: {
            /** @description accepted */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        job_id?: string;
                    };
                };
            };
            401: components["responses"]["Problem"];
            503: components["responses"]["Problem"];
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginRequest"];
            };
        };
        responses: {
            /** @description Tokens, or when a passkey must still be confirmed: mfa_required with an mfa_token. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LoginResult"];
                };
            };
            401: components["responses"]["Problem"];
        };
    };
    passkeyOptions: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasskeyOptionsRequest"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PasskeyOptions"];
                };
            };
            401: components["responses"]["Problem"];
        };
    };
    passkeyVerify: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasskeyVerifyRequest"];
            };
        };
        responses: {
            200: components["responses"]["TokenResponse"];
            401: components["responses"]["Problem"];
        };
    };
    refreshToken: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["TokenResponse"];
            401: components["responses"]["Problem"];
        };
    };
    logout: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description logged out */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Me"];
                };
            };
        };
    };
    devLogin: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DevLoginRequest"];
            };
        };
        responses: {
            200: components["responses"]["TokenResponse"];
        };
    };
    getRuntimeConfig: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RuntimeConfig"];
                };
            };
        };
    };
    getConfigValue: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                key: components["parameters"]["ConfigKey"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigValue"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    putConfigValue: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                key: components["parameters"]["ConfigKey"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfigUpdate"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigValue"];
                };
            };
            422: components["responses"]["Problem"];
        };
    };
    listChatThreads: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatThreadPage"];
                };
            };
        };
    };
    createChatThread: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["ChatThreadCreate"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatThread"];
                };
            };
        };
    };
    getLatestChat: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LatestChat"];
                };
            };
        };
    };
    getChatThread: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatThreadDetail"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    postChatMessage: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChatMessageCreate"];
            };
        };
        responses: {
            /** @description accepted; the answer streams on the stream endpoint */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatMessage"];
                };
            };
        };
    };
    streamChatThread: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Sse"];
        };
    };
    listCustomerTickets: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TicketPage"];
                };
            };
        };
    };
    listTickets: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                status?: string;
                priority?: string;
                sla_risk?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TicketPage"];
                };
            };
        };
    };
    getTicket: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Ticket"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    getTicketTimeline: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TicketEventPage"];
                };
            };
        };
    };
    dispatchTicket: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Ticket"];
                };
            };
            409: components["responses"]["Problem"];
        };
    };
    postTicketFeedback: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Feedback"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Feedback"];
                };
            };
            409: components["responses"]["Problem"];
        };
    };
    listApprovals: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                status?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApprovalPage"];
                };
            };
        };
    };
    decideApproval: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApprovalDecision"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Approval"];
                };
            };
            409: components["responses"]["Problem"];
        };
    };
    listEngineerJobs: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                /** @description open: still to do. solved: closed jobs, the engineer's history. all: both (default). */
                scope?: "all" | "open" | "solved";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkOrderPage"];
                };
            };
        };
    };
    getEngineerCalendar: {
        parameters: {
            query?: {
                start?: string;
                end?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngineerCalendar"];
                };
            };
        };
    };
    getVisitPack: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VisitPack"];
                };
            };
        };
    };
    acceptOffer: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Offer"];
                };
            };
        };
    };
    rejectOffer: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OfferReject"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Offer"];
                };
            };
        };
    };
    listDeclineCategories: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeclineCategories"];
                };
            };
        };
    };
    listHoldCategories: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeclineCategories"];
                };
            };
        };
    };
    holdJob: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OfferReject"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkOrder"];
                };
            };
        };
    };
    resumeJob: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkOrder"];
                };
            };
        };
    };
    handBackJob: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OfferReject"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkOrder"];
                };
            };
        };
    };
    listReassignments: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReassignmentPage"];
                };
            };
        };
    };
    listEligibleEngineers: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EligibleEngineers"];
                };
            };
        };
    };
    reassignTicket: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    engineer_id: string;
                    reason: string;
                };
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Offer"];
                };
            };
        };
    };
    startJob: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkOrder"];
                };
            };
        };
    };
    createCopilotSession: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["CopilotSessionCreate"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CopilotSession"];
                };
            };
        };
    };
    postCopilotMessage: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChatMessageCreate"];
            };
        };
        responses: {
            /** @description accepted; the answer streams */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CopilotMessage"];
                };
            };
        };
    };
    streamCopilotSession: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Sse"];
        };
    };
    confirmCopilotAction: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CopilotAction"];
                };
            };
        };
    };
    postJobNotes: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["JobNotes"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JobNotes"];
                };
            };
        };
    };
    draftJobLog: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DraftLog"];
                };
            };
        };
    };
    confirmJobLog: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DraftLog"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DraftLog"];
                };
            };
        };
    };
    verifyJobAsset: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    code: string;
                };
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AssetCheck"];
                };
            };
            409: components["responses"]["Problem"];
        };
    };
    requestReview: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description accepted */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReviewRequestAccepted"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    reviewJob: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["JobReview"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkOrder"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
        };
    };
    reportFixFailed: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["FixFailed"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FixFailed"];
                };
            };
        };
    };
    createUpload: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["UploadCreate"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Upload"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            413: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            503: components["responses"]["Problem"];
        };
    };
    getUpload: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Upload"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
        };
    };
    getUploadLink: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UploadLink"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            502: components["responses"]["Problem"];
        };
    };
    getEngineerAvailability: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Availability"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
        };
    };
    setEngineerAvailability: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AvailabilityDay"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Availability"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
        };
    };
    getEngineerProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngineerProfile"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    getToolGatewayContext: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ToolContext"];
                };
            };
        };
    };
    executeTool: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ToolRequest"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ToolResult"];
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            409: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
        };
    };
    listMyAssets: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyAssets"];
                };
            };
        };
    };
    getSeenBefore: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SeenBefore"];
                };
            };
        };
    };
    getLeadBoard: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadBoard"];
                };
            };
        };
    };
    getLeadMetrics: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadMetrics"];
                };
            };
        };
    };
    getWeeklyReport: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WeeklyReport"];
                };
            };
        };
    };
    getLeadAnalytics: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadAnalytics"];
                };
            };
        };
    };
    listLeadExceptions: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExceptionPage"];
                };
            };
        };
    };
    listAudit: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditPage"];
                };
            };
        };
    };
    undoAudit: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditEntry"];
                };
            };
            409: components["responses"]["Problem"];
        };
    };
    getLearningReport: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LearningReport"];
                };
            };
        };
    };
    getLearningOverview: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LearningOverview"];
                };
            };
            503: components["responses"]["Problem"];
        };
    };
    listLearnedCases: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LearnedCases"];
                };
            };
        };
    };
    listLearnedFixes: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LearnedFixes"];
                };
            };
        };
    };
    decideLearnedFix: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    approve: boolean;
                };
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ResolvedCase"];
                };
            };
            404: components["responses"]["Problem"];
            409: components["responses"]["Problem"];
        };
    };
    listUsers: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                role?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserPage"];
                };
            };
        };
    };
    createUser: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserWrite"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Me"];
                };
            };
            422: components["responses"]["Problem"];
        };
    };
    updateUser: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserWrite"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Me"];
                };
            };
            404: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
        };
    };
    listCertifications: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                engineer_id?: string;
                valid_only?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CertificationPage"];
                };
            };
        };
    };
    createCertification: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Certification"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Certification"];
                };
            };
        };
    };
    updateCertification: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Certification"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Certification"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    listContacts: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactPage"];
                };
            };
        };
    };
    createContact: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Contact"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Contact"];
                };
            };
        };
    };
    updateContact: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Contact"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Contact"];
                };
            };
        };
    };
    listJobs: {
        parameters: {
            query?: {
                status?: "queued" | "running" | "done" | "failed" | "dead";
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JobPage"];
                };
            };
            503: components["responses"]["Problem"];
        };
    };
    getJob: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Job"];
                };
            };
            404: components["responses"]["Problem"];
            503: components["responses"]["Problem"];
        };
    };
    listKbDocuments: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                doc_type?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KbDocumentPage"];
                };
            };
        };
    };
    removeKbDocument: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                doc_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description removed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KbDocument"];
                };
            };
            404: components["responses"]["Problem"];
            409: components["responses"]["Problem"];
        };
    };
    restoreKbDocument: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                doc_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description restored */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KbDocument"];
                };
            };
            404: components["responses"]["Problem"];
            409: components["responses"]["Problem"];
        };
    };
    createKbUpload: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KbUploadRequest"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KbDocument"];
                };
            };
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
        };
    };
    listIngestionRuns: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IngestionRunPage"];
                };
            };
        };
    };
    retryIngestionRun: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                run_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description queued again */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IngestionRun"];
                };
            };
            404: components["responses"]["Problem"];
            409: components["responses"]["Problem"];
        };
    };
    getKbSection: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                chunk_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KbChunk"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    listRetrievalLogs: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RetrievalLogPage"];
                };
            };
        };
    };
    listNotifications: {
        parameters: {
            query?: {
                limit?: components["parameters"]["Limit"];
                cursor?: components["parameters"]["Cursor"];
                unread?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPage"];
                };
            };
        };
    };
    createNotification: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotificationCreate"];
            };
        };
        responses: {
            /** @description created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Notification"];
                };
            };
        };
    };
    markNotificationRead: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path: {
                id: components["parameters"]["PathId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Notification"];
                };
            };
            404: components["responses"]["Problem"];
        };
    };
    streamNotifications: {
        parameters: {
            query?: {
                wait?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Sse"];
        };
    };
    syncBatch: {
        parameters: {
            query?: never;
            header?: {
                /** @description Same key + same body returns the first response. Accepted on every write. */
                "Idempotency-Key"?: components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SyncBatch"];
            };
        };
        responses: {
            /** @description ok */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SyncResult"];
                };
            };
        };
    };
}
