package com.campusvoice.servlet;

import com.campusvoice.dao.FeedbackDAO;
import com.campusvoice.model.Feedback;
import com.campusvoice.util.JsonUtil;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Servlet handling:
 *   POST /api/vote — Atomically increments the vote count for an existing feedback item
 */
@WebServlet("/api/vote")
public class VoteServlet extends HttpServlet {

    private final FeedbackDAO feedbackDAO = new FeedbackDAO();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            String body = JsonUtil.readRequestBody(req, JsonUtil.MAX_REQUEST_BYTES);
            if (body.isBlank()) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Request body cannot be empty.");
                return;
            }

            JsonElement parsed;
            try {
                parsed = JsonParser.parseString(body);
            } catch (JsonSyntaxException ex) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Malformed JSON payload.");
                return;
            }

            if (!parsed.isJsonObject()) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "JSON body must be an object.");
                return;
            }

            JsonObject json = parsed.getAsJsonObject();
            Integer feedbackId = extractPositiveId(json);
            if (feedbackId == null) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid or missing feedbackId.");
                return;
            }

            Feedback updated = feedbackDAO.upvoteFeedback(feedbackId);
            if (updated == null) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Feedback record not found.");
                return;
            }

            Map<String, Object> responsePayload = new LinkedHashMap<>();
            responsePayload.put("success", true);
            responsePayload.put("feedbackId", updated.getId());
            responsePayload.put("votes", updated.getVotes());
            responsePayload.put("newCount", updated.getVotes());

            JsonUtil.sendJson(resp, HttpServletResponse.SC_OK, responsePayload);
        } catch (IllegalArgumentException ex) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        } catch (Exception ex) {
            JsonUtil.sendError(
                resp,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to process vote at this time."
            );
        }
    }

    private Integer extractPositiveId(JsonObject json) {
        JsonElement el = json.has("feedbackId") ? json.get("feedbackId") : json.get("id");
        if (el == null || el.isJsonNull() || !el.isJsonPrimitive()) {
            return null;
        }
        try {
            int val = el.getAsInt();
            return val > 0 ? val : null;
        } catch (NumberFormatException | UnsupportedOperationException ex) {
            return null;
        }
    }
}
