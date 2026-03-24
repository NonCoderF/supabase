import kotlin.random.Random

data class Perk(val id: Int, val text: String)

fun main() {

    val categories = listOf(
        "Dining", "Fuel", "Shopping", "Travel",
        "Entertainment", "Groceries", "Healthcare",
        "Education", "Ride", "Electronics"
    )

    val types = listOf("Discount", "Cashback", "Offer")

    val brands = mapOf(
        "Shopping" to listOf("Amazon", "Flipkart", "Myntra", "Ajio"),
        "Travel" to listOf("MakeMyTrip", "Goibibo", "Yatra"),
        "Ride" to listOf("Uber", "Ola"),
        "Entertainment" to listOf("BookMyShow", "Netflix", "Spotify"),
        "Groceries" to listOf("BigBasket", "Blinkit"),
        "Dining" to listOf("Zomato", "Swiggy"),
        "Fuel" to listOf("IOCL", "HPCL", "BPCL"),
        "Electronics" to listOf("Croma", "Reliance Digital")
    )

    val perks = mutableListOf<Perk>()

    for (i in 1..500) {
        val category = categories.random()
        val type = types.random()

        val brand = brands[category]?.random() ?: "partner platform"

        val value = when (type) {
            "Discount" -> "${Random.nextInt(5, 50)}% off"
            "Cashback" -> "${Random.nextInt(2, 15)}% cashback"
            "Offer" -> listOf(
                "Buy 1 Get 1 free",
                "Flat ₹${Random.nextInt(200, 3000)} off",
                "Free subscription for ${Random.nextInt(1, 6)} months",
                "Extra reward points"
            ).random()
            else -> ""
        }

        val text = "$category | $type | $value on $brand"

        perks.add(Perk(i, text))
    }

    // Build final JSON manually (simple approach)
    val json = buildString {
        append("{\n")
        append("""  "prompt": "I want the best deals with best for my pocket",""")
        append("\n  \"perks\": [\n")

        perks.forEachIndexed { index, perk ->
            append("    { \"id\": ${perk.id}, \"text\": \"${perk.text}\" }")
            if (index != perks.lastIndex) append(",")
            append("\n")
        }

        append("  ]\n")
        append("}")
    }

    println(json)
}