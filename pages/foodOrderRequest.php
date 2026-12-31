<?php
$pageName = basename(__FILE__, '.php');
APIInfoPageStart($pageName, "Submits food order items and creates a room-service request containing the order details.");
?>
<tbody>
  <tr>
    <td>Endpoint</td>
    <td><code><?php echo $pageName; ?></code></td>
  </tr>
  <tr>
    <td>Method</td>
    <td><strong>POST (application/json)</strong></td>
  </tr>
  <tr>
    <td>Request</td>
    <td>
      <details>
        <summary><strong>Sample Request</strong></summary>
        <pre>
{
  "outletId": 5,
  "username": "demo",
  "tableNo": "101",
  "serviceId": 18,
  "guestName": "Vishwajeet Mahadik",
  "guestMobile": "7709034176",
  "items": [
    { "id": 127, "quantity": 2, "notes": "No onions" },
    { "id": 128, "quantity": 1 }
  ]
}
</pre>
        <p><code>serviceId</code> must identify an active room-service service for the outlet.
          <code>tableNo</code> must match an active room configured for that outlet; both plain and
          <code>RM-</code>-prefixed room titles are accepted.
        </p>
      </details>
    </td>
  </tr>
  <tr>
    <td>Response</td>
    <td>
      <details>
        <summary><strong>Response fields</strong></summary>
        <pre>
{
    "status": true,
    "value": "Food order submitted successfully.",
    "tableNo": "RM-101",
    "data": [
        97,
        98
    ],
    "roomRequestId": 69,
    "reqCode": "RSRQ-00000069",
    "activityLogged": true,
    "notificationDetails": {
        "status": false,
        "value": "No device found for this staff",
        "sent": 0,
        "failed": 0,
        "totalDevices": 0,
        "response": []
    }
}
</pre>
        <p>The room-service request includes the item names, quantities, and any item notes in its
          <code>note</code> field, so the order appears in room-service requests.
        </p>
      </details>
    </td>
  </tr>
</tbody>
<?php APIInfoPageEnd(); ?>