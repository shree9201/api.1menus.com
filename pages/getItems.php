<?php
$pageName = basename(__FILE__, '.php');
APIInfoPageStart($pageName, "Retrieves all available device IDs against staff id.");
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
  "id":5
}
</pre>
            </details>
        </td>
    </tr>
    <tr>
        <td>Response</td>
        <td>
            <details>
                <summary><strong>Sample response</strong></summary>
                {
                "status": true,
                "value": [
                {
                "id": "127",
                "sq": "9999",
                "userId": "5",
                "cid": "15",
                "title": "Veg Grilled Sandwich.",
                "subTitle": "",
                "vegType": "",
                "img": null,
                "populate": "NO",
                "relateMenu": null,
                "tag": "",
                "rate": "100",
                "rs_rate": "0",
                "ac_rate": null,
                "rate_big": null,
                "rate_discount": null,
                "rate_tax": "0",
                "video_link": null,
                "status": "YES",
                "body": null,
                "created_date": "2026-10-15 09:19:20",
                "updated_date": "2026-10-15 09:19:20",
                "categoryName": "Sandwich",
                "categorySubTitle": null
                }
                ]
                }
            </details>
        </td>
    </tr>
</tbody>
<?php APIInfoPageEnd(); ?>