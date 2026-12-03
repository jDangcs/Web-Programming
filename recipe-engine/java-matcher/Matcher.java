import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Pantry Pilot matching engine (Java microservice, no dependencies).
 *
 *   POST /match   ranks recipes against a pantry (set matching) and aggregates macronutrients
 *   GET  /health  liveness check
 *
 * Run (JDK 11+):  java Matcher.java            (default port 8081, or set PORT)
 *
 * Request JSON:
 *   { "pantry": ["rice", ...], "max_time": 0, "calorie_target": 2000,
 *     "recipes": [ { "id": 1, "heritage": true, "servings": 2, "total_min": 25,
 *                    "calories": 480, "protein": 38, "carbs": 45, "fat": 14,
 *                    "ingredients": [ { "name": "rice", "staple": false } ] } ] }
 * calories/protein/carbs/fat are PER SERVING; "servings" is the number the person chose.
 */
public class Matcher {

    // ---------------------------------------------------------------- HTTP
    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "8081"));
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/health", ex -> send(ex, 200, "{\"ok\":true,\"engine\":\"java\"}"));
        server.createContext("/match", ex -> {
            try {
                if (!"POST".equals(ex.getRequestMethod())) { send(ex, 405, "{\"error\":\"POST only\"}"); return; }
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                send(ex, 200, match(Json.parse(body)));
            } catch (Exception e) {
                send(ex, 400, "{\"error\":" + Json.quote(String.valueOf(e.getMessage())) + "}");
            }
        });
        server.start();
        System.out.println("Java matcher listening on http://127.0.0.1:" + port);
    }

    static void send(HttpExchange ex, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
    }

    // ---------------------------------------------------------------- matching
    static class Result {
        long id; boolean heritage; int matched, needed, totalMin;
        double score, calorieFit;
        List<String> missingNames = new ArrayList<>();
        double calories, protein, carbs, fat;
    }

    @SuppressWarnings("unchecked")
    static String match(Object parsed) {
        Map<String, Object> req = (Map<String, Object>) parsed;
        Set<String> pantry = new HashSet<>();
        for (Object o : (List<Object>) req.getOrDefault("pantry", List.of())) pantry.add(String.valueOf(o).toLowerCase().trim());
        int maxTime = (int) num(req.get("max_time"));
        double calorieTarget = req.get("calorie_target") == null ? 2000 : num(req.get("calorie_target"));
        double mealTarget = calorieTarget / 3.0;

        List<Result> results = new ArrayList<>();
        for (Object ro : (List<Object>) req.getOrDefault("recipes", List.of())) {
            Map<String, Object> r = (Map<String, Object>) ro;
            Result res = new Result();
            res.id = (long) num(r.get("id"));
            res.heritage = Boolean.TRUE.equals(r.get("heritage"));
            res.totalMin = (int) num(r.get("total_min"));
            if (maxTime > 0 && res.totalMin > maxTime) continue;

            // set matching: recipe ingredients (minus pantry staples) vs. pantry
            for (Object io : (List<Object>) r.getOrDefault("ingredients", List.of())) {
                Map<String, Object> ing = (Map<String, Object>) io;
                if (Boolean.TRUE.equals(ing.get("staple"))) continue;
                res.needed++;
                String name = String.valueOf(ing.get("name")).toLowerCase().trim();
                if (pantry.contains(name)) res.matched++; else res.missingNames.add(name);
            }
            res.score = res.needed == 0 ? 0 : (double) res.matched / res.needed;

            // macronutrient aggregation for the chosen number of servings
            double servings = num(r.get("servings"));
            double perServingKcal = num(r.get("calories"));
            res.calories = perServingKcal * servings;
            res.protein = num(r.get("protein")) * servings;
            res.carbs = num(r.get("carbs")) * servings;
            res.fat = num(r.get("fat")) * servings;
            res.calorieFit = mealTarget <= 0 ? 0 : Math.max(0, 1 - Math.abs(perServingKcal - mealTarget) / mealTarget);
            results.add(res);
        }

        // rank: most overlap, then heritage cuisines, then fewest missing, then fastest
        results.sort(Comparator
                .comparingDouble((Result x) -> -x.score)
                .thenComparing(x -> !x.heritage)
                .thenComparingInt(x -> x.needed - x.matched)
                .thenComparingInt(x -> x.totalMin));

        StringBuilder sb = new StringBuilder("{\"engine\":\"java\",\"results\":[");
        for (int i = 0; i < results.size(); i++) {
            Result x = results.get(i);
            if (i > 0) sb.append(',');
            sb.append("{\"id\":").append(x.id)
              .append(",\"matched\":").append(x.matched)
              .append(",\"needed\":").append(x.needed)
              .append(",\"missing\":").append(x.needed - x.matched)
              .append(",\"score\":").append(round(x.score))
              .append(",\"calorie_fit\":").append(round(x.calorieFit))
              .append(",\"missing_names\":[");
            for (int j = 0; j < x.missingNames.size(); j++) { if (j > 0) sb.append(','); sb.append(Json.quote(x.missingNames.get(j))); }
            sb.append("],\"totals\":{\"calories\":").append(round(x.calories))
              .append(",\"protein\":").append(round(x.protein))
              .append(",\"carbs\":").append(round(x.carbs))
              .append(",\"fat\":").append(round(x.fat)).append("}}");
        }
        return sb.append("]}").toString();
    }

    static double num(Object o) { return o instanceof Number ? ((Number) o).doubleValue() : 0; }
    static double round(double d) { return Math.round(d * 1000.0) / 1000.0; }

    // ---------------------------------------------------------------- tiny JSON parser
    static class Json {
        private final String s; private int i = 0;
        private Json(String s) { this.s = s; }
        static Object parse(String text) {
            Json p = new Json(text); Object v = p.value(); p.ws();
            if (p.i != p.s.length()) throw new IllegalArgumentException("Unexpected trailing data");
            return v;
        }
        static String quote(String t) {
            StringBuilder b = new StringBuilder("\"");
            for (char c : t.toCharArray()) {
                if (c == '"' || c == '\\') b.append('\\').append(c);
                else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                else b.append(c);
            }
            return b.append('"').toString();
        }
        private void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
        private Object value() {
            ws();
            if (i >= s.length()) throw new IllegalArgumentException("Unexpected end of JSON");
            char c = s.charAt(i);
            if (c == '{') return object();
            if (c == '[') return array();
            if (c == '"') return string();
            if (s.startsWith("true", i)) { i += 4; return Boolean.TRUE; }
            if (s.startsWith("false", i)) { i += 5; return Boolean.FALSE; }
            if (s.startsWith("null", i)) { i += 4; return null; }
            return number();
        }
        private Map<String, Object> object() {
            Map<String, Object> m = new LinkedHashMap<>(); i++; ws();
            if (s.charAt(i) == '}') { i++; return m; }
            while (true) {
                ws(); String k = string(); ws(); expect(':'); m.put(k, value()); ws();
                if (s.charAt(i) == ',') { i++; continue; }
                expect('}'); return m;
            }
        }
        private List<Object> array() {
            List<Object> l = new ArrayList<>(); i++; ws();
            if (s.charAt(i) == ']') { i++; return l; }
            while (true) {
                l.add(value()); ws();
                if (s.charAt(i) == ',') { i++; continue; }
                expect(']'); return l;
            }
        }
        private String string() {
            expect('"'); StringBuilder b = new StringBuilder();
            while (true) {
                char c = s.charAt(i++);
                if (c == '"') return b.toString();
                if (c == '\\') {
                    char e = s.charAt(i++);
                    switch (e) {
                        case 'n': b.append('\n'); break; case 't': b.append('\t'); break; case 'r': b.append('\r'); break;
                        case 'b': b.append('\b'); break; case 'f': b.append('\f'); break;
                        case 'u': b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; break;
                        default: b.append(e);
                    }
                } else b.append(c);
            }
        }
        private Double number() {
            int start = i;
            while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            if (start == i) throw new IllegalArgumentException("Bad JSON at position " + i);
            return Double.valueOf(s.substring(start, i));
        }
        private void expect(char c) {
            if (i >= s.length() || s.charAt(i) != c) throw new IllegalArgumentException("Expected '" + c + "' at position " + i);
            i++;
        }
    }
}
