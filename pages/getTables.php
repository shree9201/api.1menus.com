<?php
$pageName = basename(__FILE__, '.php');
APIInfoPageStart($pageName, "Retrieves outlet tables, optionally limited to QR codes assigned to a staff member.");
?>
<tbody>
    <tr>
        <td>Endpoint</td>
        <td><code><?php echo $pageName; ?></code></td>
    </tr>
    <tr>
        <td>Method</td>
        <td><strong>POST</strong></td>
    </tr>
    <tr>
        <td>Request</td>
        <td>
            <details>
                <summary><strong>Sample Request</strong></summary>
                <pre>
{
  "outletId":5,
  "staffId": 1
}

</pre>
            </details>
            <p>Omit <code>staffId</code> or pass <code>0</code> to retrieve all active tables. A positive <code>staffId</code> must belong to an active staff member (<code>status=YES</code>) in the outlet. The API reads <code>staff.assignedAssets</code> entries such as <code>table:1,table:2,room:4</code>, extracts the numeric IDs, and returns only matching active QR codes with their table/room names.</p>
        </td>
    </tr>
    <tr>
        <td>Response</td>
        <td>
            <details>
                <summary><strong>Sample response</strong></summary>
                {
                "status": "true",
                "value": "Tables fetched successfully",
                "count": 6,
                "tablesList": [
                {
                "id": "1",
                "object": "RM",
                "title": "RM-101",
                "isOrderButton": "YES",
                "order_status": "FREE"
                },
                {
                "id": "2",
                "object": "RM",
                "title": "RM-102",
                "isOrderButton": "YES",
                "order_status": "FREE"
                },
                {
                "id": "3",
                "object": "RM",
                "title": "RM-102",
                "isOrderButton": "YES",
                "order_status": "FREE"
                },
                {
                "id": "16",
                "object": "RM",
                "title": "RM-103",
                "isOrderButton": "YES",
                "order_status": "FREE"
                },
                {
                "id": "17",
                "object": "RM",
                "title": "RM-201",
                "isOrderButton": "YES",
                "order_status": "FREE"
                },
                {
                "id": "18",
                "object": "TB",
                "title": "TB-5",
                "isOrderButton": "YES",
                "order_status": "FREE"
                }
                ]
                }
            </details>
        </td>
    </tr>
</tbody>
<?php APIInfoPageEnd(); ?>