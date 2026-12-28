# Show the shop in 5 minutes

## Before the customer comes
1. Start the backend and the frontend (see `README.md`). Open http://localhost:5173.
2. **Window 1:** the shop, as a guest. **Window 2 (private window):** log in as `admin@scoopy.demo`.
3. In window 2, open **Admin > Overview** and press **Add sample orders**. You get 24 orders: four open ones, the others from the last six days. They do not use stock.
4. In window 1, empty the cart. Check that **Reduce animations** (bottom of the page) is off, so the 3D cone shows.
5. The shop is open 11 AM to 10 PM (Saturday 10 AM to 11:30 PM, Sunday 10 AM to 11 PM). At other times "Now" is not possible at checkout: choose **Pick a time**.

## The demo
| Time | Window | Do this | Say this |
|---|---|---|---|
| 0:00 | Shop | Home page. Drag the 3D cone, tap a scoop. | "Customers can play with the ice cream before they buy." |
| 0:30 | Shop | **Build a Sundae**: choose **Paper cup**, **Large**, change one flavour, add **Whipped Cream** and **Cherry on Top**. | "The price and the 3D picture change at once." |
| 1:15 | Shop | **Add to Cart**, then add one more flavour from the **Menu**. Open the cart. | "The cart shows the real sundae. If something sells out, it tells the customer here." |
| 1:45 | Shop | **Checkout**: fill in name, mobile, address and PIN. **Place order**, then **Track my order**. | "Guests can order too. No account needed." |
| 2:15 | Admin | **Kitchen screen** (open it before the demo, press **Turn on the sound**). Your order comes in with a bell. Press **Start**, wait 5 seconds, **Ready**, wait, then **Rider took it**. Last, set it to **Delivered** in **Orders**. | "The kitchen sees the order at once. One tap each." |
| 2:45 | Shop | Watch the order page. Tap the small pictures to see each item. | "...and the customer sees the sundae being made." |
| 3:30 | Admin | **Overview**: revenue, top flavours, stock warnings. | "The owner sees the business on one page." |
| 4:00 | Admin | **Themes**: apply **Diwali** or **Holi**. Then reload the shop. | "The whole shop changes for a festival, with one click." |
| 4:30 | Shop | Press **हि** for Hindi, then the moon for dark mode. | "It works in Hindi and in the dark." |

**If the customer asks for more:**
- **Gift:** at checkout, tick **This is a gift for someone** and write a message. It shows up on the kitchen screen.
- **WhatsApp:** *Build a Sundae > Share on WhatsApp* sends the sundae to a friend.
- **Birthday:** log in as a customer, *Account > Birthday treat*, choose today. The cart then offers 20% off.

**If you have one more minute:** on a phone, *Build a Sundae > See it on your table* puts the sundae on a real table. On an iPhone use **Safari**: Chrome there cannot do it. Try it on that phone first. It needs https, so it does not work with `localhost` from another device.

## Good answers to have ready
- **Payment:** pay on delivery only. Online payment is not built yet. That also matters for gifts: the shop has to call the sender about payment.
- **Photos and reviews:** the pictures are drawings. Reviews marked "Sample review" are examples; real ones come from customers.
- **Ratings:** the star numbers on the menu start with example values.

## After the demo
1. **Admin > Overview > Remove sample orders.** Your own test order stays; you can mark it as cancelled only before it is delivered.
2. **Admin > Themes:** put the theme back.

## If something goes wrong
- **Menu shows, but ordering fails:** the backend is not running. Start it again.
- **No 3D cone:** "Reduce animations" is on, in the page or in Windows. The flat picture still works.
- **The internet is gone:** fine. The shop runs on this laptop, and the fonts are part of the app.
